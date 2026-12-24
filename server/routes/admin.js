'use strict';

const express = require('express');
const crypto = require('node:crypto');
const { getKv, setKv, hydrateService, DEFAULT_SETTINGS, DEFAULT_CONTENT } = require('../db');
const { requireAdmin, hashPassword, sanitizeUser, logAudit } = require('../auth');
const { uploadImage, validateUploadedImage, safeRemoveUpload } = require('../upload');
const {
  slugify,
  cleanText,
  cleanMultiline,
  isValidEmail,
  isSafeUrl,
  parsePrice,
  parseIntSafe,
  csvCell,
  VALID_REQUEST_STATUSES,
  VALID_PRICE_MODES,
} = require('../utils');

function ensureUniqueSlug(db, table, baseSlug, excludeId = null) {
  let candidate = slugify(baseSlug);
  let i = 2;
  while (true) {
    const row = excludeId
      ? db.prepare(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`).get(candidate, excludeId)
      : db.prepare(`SELECT id FROM ${table} WHERE slug = ?`).get(candidate);
    if (!row) return candidate;
    candidate = `${slugify(baseSlug)}-${i}`;
    i += 1;
  }
}

function createAdminRouter(db) {
  const router = express.Router();
  router.use(requireAdmin);

  // ---------------- DASHBOARD STATS ----------------
  router.get('/stats', (_req, res) => {
    const now = new Date();
    const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const totalServices = db.prepare('SELECT COUNT(*) AS c FROM services').get().c;
    const activeServices = db.prepare('SELECT COUNT(*) AS c FROM services WHERE is_active = 1').get().c;
    const totalCategories = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
    const totalClients = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'CLIENT'").get().c;
    const totalRequests = db.prepare('SELECT COUNT(*) AS c FROM service_requests').get().c;
    const newRequests = db.prepare("SELECT COUNT(*) AS c FROM service_requests WHERE status = 'new'").get().c;
    const requestsThisMonth = db.prepare('SELECT COUNT(*) AS c FROM service_requests WHERE created_at >= ?').get(monthStart).c;
    const confirmedRequests = db.prepare("SELECT COUNT(*) AS c FROM service_requests WHERE status IN ('confirmed', 'completed')").get().c;
    const unreadMessages = db.prepare("SELECT COUNT(*) AS c FROM contact_messages WHERE status = 'unread'").get().c;
    const totalMessages = db.prepare('SELECT COUNT(*) AS c FROM contact_messages').get().c;

    const views30Days = db.prepare('SELECT COUNT(*) AS c FROM page_views WHERE created_at >= ?').get(d30).c;
    const uniqueVisitors30Days = db.prepare('SELECT COUNT(DISTINCT visitor_hash) AS c FROM page_views WHERE created_at >= ?').get(d30).c;
    const totalViews = db.prepare('SELECT COUNT(*) AS c FROM page_views').get().c;

    const revenueRow = db.prepare(`
      SELECT COALESCE(SUM(COALESCE(r.quoted_price, s.price, 0)), 0) AS total
      FROM service_requests r
      LEFT JOIN services s ON s.id = r.service_id
      WHERE r.status IN ('confirmed', 'completed')
    `).get();
    const estimatedRevenue = Number(revenueRow?.total || 0);

    const conversionRate = totalRequests > 0
      ? Math.round((confirmedRequests / totalRequests) * 100)
      : 0;

    // Last 6 months trend
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(dt.getFullYear(), dt.getMonth(), 1).toISOString();
      const end = new Date(dt.getFullYear(), dt.getMonth() + 1, 1).toISOString();
      const label = dt.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');

      const demandes = db.prepare(
        'SELECT COUNT(*) AS c FROM service_requests WHERE created_at >= ? AND created_at < ?'
      ).get(start, end).c;
      const confirmees = db.prepare(
        "SELECT COUNT(*) AS c FROM service_requests WHERE status IN ('confirmed', 'completed') AND created_at >= ? AND created_at < ?"
      ).get(start, end).c;
      const vues = db.prepare(
        'SELECT COUNT(*) AS c FROM page_views WHERE created_at >= ? AND created_at < ?'
      ).get(start, end).c;

      months.push({
        month: label.charAt(0).toUpperCase() + label.slice(1),
        demandes,
        confirmees,
        vues,
      });
    }

    // Status breakdown
    const statusLabels = {
      new: 'Nouvelles',
      in_review: 'En étude',
      quoted: 'Devis envoyé',
      confirmed: 'Confirmées',
      completed: 'Terminées',
      cancelled: 'Annulées',
    };
    const statusBreakdown = VALID_REQUEST_STATUSES.map((status) => ({
      status,
      label: statusLabels[status],
      count: db.prepare('SELECT COUNT(*) AS c FROM service_requests WHERE status = ?').get(status).c,
    }));

    // Category distribution
    const byCategory = db.prepare(`
      SELECT c.name,
             COUNT(DISTINCT s.id) AS services,
             COUNT(DISTINCT r.id) AS demandes
      FROM categories c
      LEFT JOIN services s ON s.category_id = c.id
      LEFT JOIN service_requests r ON r.service_id = s.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `).all();

    // Top services (by views + requests)
    const topServices = db.prepare(`
      SELECT s.id, s.title, s.views_count,
             COUNT(r.id) AS requests_count
      FROM services s
      LEFT JOIN service_requests r ON r.service_id = s.id
      GROUP BY s.id
      ORDER BY requests_count DESC, s.views_count DESC, s.sort_order ASC
      LIMIT 6
    `).all();

    const recentRequests = db.prepare(`
      SELECT id, reference, service_title, full_name, email, status, quoted_price, created_at
      FROM service_requests
      ORDER BY created_at DESC
      LIMIT 6
    `).all();

    res.json({
      stats: {
        totalServices,
        activeServices,
        totalCategories,
        totalClients,
        totalRequests,
        newRequests,
        requestsThisMonth,
        confirmedRequests,
        conversionRate,
        unreadMessages,
        totalMessages,
        views30Days,
        uniqueVisitors30Days,
        totalViews,
        estimatedRevenue,
        monthlyTrend: months,
        statusBreakdown,
        byCategory,
        topServices,
        recentRequests,
      },
    });
  });

  // ---------------- IMAGE UPLOAD ----------------
  router.post('/upload', (req, res) => {
    uploadImage.single('image')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'Image trop volumineuse (maximum 5 Mo).' });
        }
        return res.status(400).json({ error: err.message || 'Erreur lors de l’envoi de l’image.' });
      }
      const result = validateUploadedImage(req.file);
      if (!result.ok) {
        return res.status(400).json({ error: result.error });
      }
      logAudit(db, {
        user: req.user,
        action: 'UPLOAD_IMAGE',
        entityType: 'media',
        details: result.url,
        req,
      });
      res.status(201).json({ url: result.url });
    });
  });

  // ---------------- CATEGORIES CRUD ----------------
  router.get('/categories', (_req, res) => {
    const rows = db.prepare(`
      SELECT c.*, COUNT(s.id) AS service_count
      FROM categories c
      LEFT JOIN services s ON s.category_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `).all();
    res.json({ categories: rows });
  });

  router.post('/categories', (req, res) => {
    const name = cleanText(req.body?.name || '', 120);
    const description = cleanMultiline(req.body?.description || '', 600);
    const imageUrl = cleanText(req.body?.image_url || '', 300);
    const sortOrder = parseIntSafe(req.body?.sort_order, 0, 0, 9999);
    const isActive = req.body?.is_active === false ? 0 : 1;

    if (name.length < 2) {
      return res.status(400).json({ error: 'Le nom de la catégorie est requis.' });
    }
    if (!isSafeUrl(imageUrl)) {
      return res.status(400).json({ error: 'URL d’image invalide.' });
    }

    const slug = ensureUniqueSlug(db, 'categories', req.body?.slug || name);
    const now = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO categories (name, slug, description, image_url, sort_order, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, slug, description, imageUrl, sortOrder, isActive, now, now);

    const created = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
    logAudit(db, {
      user: req.user,
      action: 'CREATE_CATEGORY',
      entityType: 'category',
      entityId: created.id,
      details: created.name,
      req,
    });
    res.status(201).json({ category: created });
  });

  router.put('/categories/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Catégorie introuvable.' });

    const name = cleanText(req.body?.name ?? existing.name, 120);
    const description = cleanMultiline(req.body?.description ?? existing.description, 600);
    const imageUrl = cleanText(req.body?.image_url ?? existing.image_url, 300);
    const sortOrder = parseIntSafe(req.body?.sort_order ?? existing.sort_order, 0, 0, 9999);
    const isActive = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active;

    if (name.length < 2) {
      return res.status(400).json({ error: 'Le nom de la catégorie est requis.' });
    }
    if (!isSafeUrl(imageUrl)) {
      return res.status(400).json({ error: 'URL d’image invalide.' });
    }

    const slug = ensureUniqueSlug(db, 'categories', req.body?.slug || name, id);
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE categories
      SET name = ?, slug = ?, description = ?, image_url = ?, sort_order = ?, is_active = ?, updated_at = ?
      WHERE id = ?
    `).run(name, slug, description, imageUrl, sortOrder, isActive, now, id);

    const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    logAudit(db, {
      user: req.user,
      action: 'UPDATE_CATEGORY',
      entityType: 'category',
      entityId: id,
      details: name,
      req,
    });
    res.json({ category: updated });
  });

  router.delete('/categories/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Catégorie introuvable.' });

    db.prepare('UPDATE services SET category_id = NULL WHERE category_id = ?').run(id);
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);

    logAudit(db, {
      user: req.user,
      action: 'DELETE_CATEGORY',
      entityType: 'category',
      entityId: id,
      details: existing.name,
      req,
    });
    res.json({ ok: true });
  });

  // ---------------- SERVICES CRUD ----------------
  router.get('/services', (_req, res) => {
    const rows = db.prepare(`
      SELECT s.*, c.name AS category_name, c.slug AS category_slug,
             (SELECT COUNT(*) FROM service_requests r WHERE r.service_id = s.id) AS requests_count
      FROM services s
      LEFT JOIN categories c ON c.id = s.category_id
      ORDER BY s.sort_order ASC, s.id DESC
    `).all();
    res.json({
      services: rows.map((r) => ({
        ...hydrateService(r),
        requests_count: r.requests_count || 0,
      })),
    });
  });

  function sanitizeObjectives(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.map((item) => cleanText(String(item || ''), 250)).filter(Boolean).slice(0, 20);
  }

  function sanitizeModules(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .map((m) => ({
        title: cleanText(m?.title || '', 160),
        details: cleanText(m?.details || '', 400),
      }))
      .filter((m) => m.title)
      .slice(0, 24);
  }

  router.post('/services', (req, res) => {
    const title = cleanText(req.body?.title || '', 180);
    if (title.length < 2) {
      return res.status(400).json({ error: 'Le titre du service est requis.' });
    }

    const imageUrl = cleanText(req.body?.image_url || '', 300);
    if (!isSafeUrl(imageUrl)) {
      return res.status(400).json({ error: 'URL d’image invalide.' });
    }

    const categoryId = req.body?.category_id ? parseIntSafe(req.body.category_id, 0, 1, 999999) : null;
    if (categoryId && !db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)) {
      return res.status(400).json({ error: 'Catégorie introuvable.' });
    }

    const priceMode = VALID_PRICE_MODES.includes(req.body?.price_mode) ? req.body.price_mode : 'quote';
    const price = parsePrice(req.body?.price);
    const slug = ensureUniqueSlug(db, 'services', req.body?.slug || title);
    const now = new Date().toISOString();

    const result = db.prepare(`
      INSERT INTO services (
        category_id, title, slug, short_description, full_description,
        objectives_json, target_audience, prerequisites, modules_json,
        duration, format, level, price, price_mode, price_label,
        next_session, image_url, cta_label, is_featured, is_active, sort_order,
        views_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
    `).run(
      categoryId,
      title,
      slug,
      cleanMultiline(req.body?.short_description || '', 500),
      cleanMultiline(req.body?.full_description || '', 6000),
      JSON.stringify(sanitizeObjectives(req.body?.objectives)),
      cleanText(req.body?.target_audience || '', 400),
      cleanText(req.body?.prerequisites || '', 400),
      JSON.stringify(sanitizeModules(req.body?.modules)),
      cleanText(req.body?.duration || '', 120),
      cleanText(req.body?.format || '', 120),
      cleanText(req.body?.level || '', 120),
      price,
      priceMode,
      cleanText(req.body?.price_label || '', 100),
      cleanText(req.body?.next_session || '', 120),
      imageUrl,
      cleanText(req.body?.cta_label || 'Demander ce service', 80),
      req.body?.is_featured ? 1 : 0,
      req.body?.is_active === false ? 0 : 1,
      parseIntSafe(req.body?.sort_order, 0, 0, 9999),
      now,
      now
    );

    const created = db.prepare(`
      SELECT s.*, c.name AS category_name, c.slug AS category_slug
      FROM services s LEFT JOIN categories c ON c.id = s.category_id
      WHERE s.id = ?
    `).get(result.lastInsertRowid);

    logAudit(db, {
      user: req.user,
      action: 'CREATE_SERVICE',
      entityType: 'service',
      entityId: created.id,
      details: created.title,
      req,
    });
    res.status(201).json({ service: hydrateService(created) });
  });

  router.put('/services/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Service introuvable.' });

    const title = cleanText(req.body?.title ?? existing.title, 180);
    if (title.length < 2) {
      return res.status(400).json({ error: 'Le titre du service est requis.' });
    }

    const imageUrl = req.body?.image_url !== undefined ? cleanText(req.body.image_url, 300) : existing.image_url;
    if (!isSafeUrl(imageUrl)) {
      return res.status(400).json({ error: 'URL d’image invalide.' });
    }

    const categoryId = req.body?.category_id !== undefined
      ? (req.body.category_id ? parseIntSafe(req.body.category_id, 0, 1, 999999) : null)
      : existing.category_id;

    if (categoryId && !db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)) {
      return res.status(400).json({ error: 'Catégorie introuvable.' });
    }

    const priceMode = req.body?.price_mode !== undefined && VALID_PRICE_MODES.includes(req.body.price_mode)
      ? req.body.price_mode
      : existing.price_mode;
    const price = req.body?.price !== undefined ? parsePrice(req.body.price) : existing.price;
    const slug = req.body?.slug !== undefined || req.body?.title !== undefined
      ? ensureUniqueSlug(db, 'services', req.body?.slug || title, id)
      : existing.slug;
    const now = new Date().toISOString();

    if (existing.image_url && existing.image_url !== imageUrl && existing.image_url.startsWith('/uploads/')) {
      safeRemoveUpload(existing.image_url);
    }

    db.prepare(`
      UPDATE services SET
        category_id = ?, title = ?, slug = ?, short_description = ?, full_description = ?,
        objectives_json = ?, target_audience = ?, prerequisites = ?, modules_json = ?,
        duration = ?, format = ?, level = ?, price = ?, price_mode = ?, price_label = ?,
        next_session = ?, image_url = ?, cta_label = ?, is_featured = ?, is_active = ?,
        sort_order = ?, updated_at = ?
      WHERE id = ?
    `).run(
      categoryId,
      title,
      slug,
      req.body?.short_description !== undefined ? cleanMultiline(req.body.short_description, 500) : existing.short_description,
      req.body?.full_description !== undefined ? cleanMultiline(req.body.full_description, 6000) : existing.full_description,
      req.body?.objectives !== undefined ? JSON.stringify(sanitizeObjectives(req.body.objectives)) : existing.objectives_json,
      req.body?.target_audience !== undefined ? cleanText(req.body.target_audience, 400) : existing.target_audience,
      req.body?.prerequisites !== undefined ? cleanText(req.body.prerequisites, 400) : existing.prerequisites,
      req.body?.modules !== undefined ? JSON.stringify(sanitizeModules(req.body.modules)) : existing.modules_json,
      req.body?.duration !== undefined ? cleanText(req.body.duration, 120) : existing.duration,
      req.body?.format !== undefined ? cleanText(req.body.format, 120) : existing.format,
      req.body?.level !== undefined ? cleanText(req.body.level, 120) : existing.level,
      price,
      priceMode,
      req.body?.price_label !== undefined ? cleanText(req.body.price_label, 100) : existing.price_label,
      req.body?.next_session !== undefined ? cleanText(req.body.next_session, 120) : existing.next_session,
      imageUrl,
      req.body?.cta_label !== undefined ? cleanText(req.body.cta_label, 80) : existing.cta_label,
      req.body?.is_featured !== undefined ? (req.body.is_featured ? 1 : 0) : existing.is_featured,
      req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
      req.body?.sort_order !== undefined ? parseIntSafe(req.body.sort_order, 0, 0, 9999) : existing.sort_order,
      now,
      id
    );

    const updated = db.prepare(`
      SELECT s.*, c.name AS category_name, c.slug AS category_slug
      FROM services s LEFT JOIN categories c ON c.id = s.category_id
      WHERE s.id = ?
    `).get(id);

    logAudit(db, {
      user: req.user,
      action: 'UPDATE_SERVICE',
      entityType: 'service',
      entityId: id,
      details: title,
      req,
    });
    res.json({ service: hydrateService(updated) });
  });

  router.delete('/services/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Service introuvable.' });

    if (existing.image_url && existing.image_url.startsWith('/uploads/')) {
      safeRemoveUpload(existing.image_url);
    }

    db.prepare('DELETE FROM services WHERE id = ?').run(id);
    logAudit(db, {
      user: req.user,
      action: 'DELETE_SERVICE',
      entityType: 'service',
      entityId: id,
      details: existing.title,
      req,
    });
    res.json({ ok: true });
  });

  // ---------------- REQUESTS MANAGEMENT ----------------
  router.get('/requests', (req, res) => {
    const status = cleanText(String(req.query.status || ''), 40);
    const search = cleanText(String(req.query.q || ''), 120).toLowerCase();

    let sql = 'SELECT * FROM service_requests WHERE 1=1';
    const params = [];

    if (status && status !== 'all' && VALID_REQUEST_STATUSES.includes(status)) {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (search) {
      sql += ' AND (LOWER(reference) LIKE ? OR LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(service_title) LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    sql += ' ORDER BY created_at DESC';
    res.json({ requests: db.prepare(sql).all(...params) });
  });

  router.put('/requests/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare('SELECT * FROM service_requests WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Demande introuvable.' });

    const status = VALID_REQUEST_STATUSES.includes(req.body?.status) ? req.body.status : existing.status;
    const quotedPrice = req.body?.quoted_price !== undefined ? parsePrice(req.body.quoted_price) : existing.quoted_price;
    const adminNotes = req.body?.admin_notes !== undefined ? cleanMultiline(req.body.admin_notes, 3000) : existing.admin_notes;
    const clientResponse = req.body?.client_response !== undefined ? cleanMultiline(req.body.client_response, 3000) : existing.client_response;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE service_requests
      SET status = ?, quoted_price = ?, admin_notes = ?, client_response = ?, updated_at = ?
      WHERE id = ?
    `).run(status, quotedPrice, adminNotes, clientResponse, now, id);

    const updated = db.prepare('SELECT * FROM service_requests WHERE id = ?').get(id);
    logAudit(db, {
      user: req.user,
      action: 'UPDATE_REQUEST',
      entityType: 'service_request',
      entityId: id,
      details: `${existing.reference} -> ${status}`,
      req,
    });
    res.json({ request: updated });
  });

  router.delete('/requests/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare('SELECT * FROM service_requests WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Demande introuvable.' });

    db.prepare('DELETE FROM service_requests WHERE id = ?').run(id);
    logAudit(db, {
      user: req.user,
      action: 'DELETE_REQUEST',
      entityType: 'service_request',
      entityId: id,
      details: existing.reference,
      req,
    });
    res.json({ ok: true });
  });

  router.get('/requests/export', (_req, res) => {
    const rows = db.prepare('SELECT * FROM service_requests ORDER BY created_at DESC').all();
    const header = [
      'Référence',
      'Date',
      'Service',
      'Nom',
      'Email',
      'Téléphone',
      'Organisation',
      'Format',
      'Participants',
      'Statut',
      'Montant devis',
      'Message',
    ].map(csvCell).join(';');

    const lines = rows.map((r) => [
      r.reference,
      r.created_at,
      r.service_title,
      r.full_name,
      r.email,
      r.phone,
      r.organization,
      r.preferred_format,
      r.participants,
      r.status,
      r.quoted_price ?? '',
      r.message,
    ].map(csvCell).join(';'));

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="demandes-master-learning.csv"');
    res.send(`\uFEFF${header}\n${lines.join('\n')}`);
  });

  // ---------------- CLIENTS MANAGEMENT ----------------
  router.get('/clients', (req, res) => {
    const search = cleanText(String(req.query.q || ''), 120).toLowerCase();
    let sql = `
      SELECT u.id, u.name, u.email, u.role, u.phone, u.organization, u.is_active,
             u.created_at, u.updated_at,
             (SELECT COUNT(*) FROM service_requests r WHERE r.user_id = u.id) AS requests_count
      FROM users u
      WHERE u.role = 'CLIENT'
    `;
    const params = [];
    if (search) {
      sql += ' AND (LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.organization) LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    sql += ' ORDER BY u.created_at DESC';
    res.json({
      clients: db.prepare(sql).all(...params).map((c) => ({
        ...c,
        is_active: Boolean(c.is_active),
      })),
    });
  });

  router.put('/clients/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'CLIENT'").get(id);
    if (!existing) return res.status(404).json({ error: 'Client introuvable.' });

    const isActive = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active;
    db.prepare('UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?').run(
      isActive,
      new Date().toISOString(),
      id
    );
    if (!isActive) {
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
    }

    logAudit(db, {
      user: req.user,
      action: isActive ? 'ACTIVATE_CLIENT' : 'SUSPEND_CLIENT',
      entityType: 'user',
      entityId: id,
      details: existing.email,
      req,
    });
    res.json({ ok: true, is_active: Boolean(isActive) });
  });

  router.post('/clients/:id/reset-password', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'CLIENT'").get(id);
    if (!existing) return res.status(404).json({ error: 'Client introuvable.' });

    const tempPassword = `MLA-${crypto.randomBytes(4).toString('hex')}`;
    db.prepare('UPDATE users SET password_hash = ?, must_change_password = 1, updated_at = ? WHERE id = ?').run(
      hashPassword(tempPassword),
      new Date().toISOString(),
      id
    );
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);

    logAudit(db, {
      user: req.user,
      action: 'RESET_CLIENT_PASSWORD',
      entityType: 'user',
      entityId: id,
      details: existing.email,
      req,
    });
    res.json({ ok: true, temporary_password: tempPassword });
  });

  router.delete('/clients/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'CLIENT'").get(id);
    if (!existing) return res.status(404).json({ error: 'Client introuvable.' });

    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    logAudit(db, {
      user: req.user,
      action: 'DELETE_CLIENT',
      entityType: 'user',
      entityId: id,
      details: existing.email,
      req,
    });
    res.json({ ok: true });
  });

  // ---------------- MESSAGES MANAGEMENT ----------------
  router.get('/messages', (_req, res) => {
    res.json({
      messages: db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC').all(),
    });
  });

  router.put('/messages/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const status = ['unread', 'read', 'archived'].includes(req.body?.status) ? req.body.status : 'read';
    db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, id);
    res.json({ ok: true, status });
  });

  router.delete('/messages/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    db.prepare('DELETE FROM contact_messages WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // ---------------- TESTIMONIALS CRUD ----------------
  router.get('/testimonials', (_req, res) => {
    res.json({
      testimonials: db.prepare('SELECT * FROM testimonials ORDER BY sort_order ASC, id DESC').all(),
    });
  });

  router.post('/testimonials', (req, res) => {
    const authorName = cleanText(req.body?.author_name || '', 120);
    const quote = cleanMultiline(req.body?.quote || '', 1200);
    if (!authorName || !quote) {
      return res.status(400).json({ error: 'Nom de l’auteur et témoignage requis.' });
    }
    const result = db.prepare(`
      INSERT INTO testimonials (author_name, author_role, organization, quote, service_label, rating, is_active, sort_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      authorName,
      cleanText(req.body?.author_role || '', 120),
      cleanText(req.body?.organization || '', 120),
      quote,
      cleanText(req.body?.service_label || '', 120),
      parseIntSafe(req.body?.rating, 5, 1, 5),
      req.body?.is_active === false ? 0 : 1,
      parseIntSafe(req.body?.sort_order, 0, 0, 999),
      new Date().toISOString()
    );
    res.status(201).json({
      testimonial: db.prepare('SELECT * FROM testimonials WHERE id = ?').get(result.lastInsertRowid),
    });
  });

  router.put('/testimonials/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Témoignage introuvable.' });

    db.prepare(`
      UPDATE testimonials
      SET author_name = ?, author_role = ?, organization = ?, quote = ?, service_label = ?,
          rating = ?, is_active = ?, sort_order = ?
      WHERE id = ?
    `).run(
      cleanText(req.body?.author_name ?? existing.author_name, 120),
      cleanText(req.body?.author_role ?? existing.author_role, 120),
      cleanText(req.body?.organization ?? existing.organization, 120),
      cleanMultiline(req.body?.quote ?? existing.quote, 1200),
      cleanText(req.body?.service_label ?? existing.service_label, 120),
      parseIntSafe(req.body?.rating ?? existing.rating, 5, 1, 5),
      req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
      parseIntSafe(req.body?.sort_order ?? existing.sort_order, 0, 0, 999),
      id
    );
    res.json({ testimonial: db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id) });
  });

  router.delete('/testimonials/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    db.prepare('DELETE FROM testimonials WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // ---------------- FAQ CRUD ----------------
  router.get('/faqs', (_req, res) => {
    res.json({ faqs: db.prepare('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC').all() });
  });

  router.post('/faqs', (req, res) => {
    const question = cleanText(req.body?.question || '', 300);
    const answer = cleanMultiline(req.body?.answer || '', 2000);
    if (!question || !answer) {
      return res.status(400).json({ error: 'Question et réponse requises.' });
    }
    const result = db.prepare(`
      INSERT INTO faqs (question, answer, is_active, sort_order, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      question,
      answer,
      req.body?.is_active === false ? 0 : 1,
      parseIntSafe(req.body?.sort_order, 0, 0, 999),
      new Date().toISOString()
    );
    res.status(201).json({ faq: db.prepare('SELECT * FROM faqs WHERE id = ?').get(result.lastInsertRowid) });
  });

  router.put('/faqs/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    const existing = db.prepare('SELECT * FROM faqs WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Question introuvable.' });

    db.prepare('UPDATE faqs SET question = ?, answer = ?, is_active = ?, sort_order = ? WHERE id = ?').run(
      cleanText(req.body?.question ?? existing.question, 300),
      cleanMultiline(req.body?.answer ?? existing.answer, 2000),
      req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
      parseIntSafe(req.body?.sort_order ?? existing.sort_order, 0, 0, 999),
      id
    );
    res.json({ faq: db.prepare('SELECT * FROM faqs WHERE id = ?').get(id) });
  });

  router.delete('/faqs/:id', (req, res) => {
    const id = parseIntSafe(req.params.id, 0, 1, 999999);
    db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // ---------------- SETTINGS & CONTENT ----------------
  router.get('/settings', (_req, res) => {
    res.json({
      settings: { ...DEFAULT_SETTINGS, ...getKv(db, 'settings', {}) },
      content: { ...DEFAULT_CONTENT, ...getKv(db, 'content', {}) },
    });
  });

  router.put('/settings', (req, res) => {
    const current = { ...DEFAULT_SETTINGS, ...getKv(db, 'settings', {}) };
    const incoming = req.body || {};

    const urlFields = ['logo_url', 'social_facebook', 'social_instagram', 'social_linkedin', 'social_tiktok', 'social_youtube'];
    for (const f of urlFields) {
      if (incoming[f] !== undefined && !isSafeUrl(incoming[f])) {
        return res.status(400).json({ error: `URL invalide pour ${f}.` });
      }
    }

    const updated = {
      ...current,
      agency_name: cleanText(incoming.agency_name ?? current.agency_name, 120) || 'MASTER LEARNING AGENCY',
      agency_subtitle: cleanText(incoming.agency_subtitle ?? current.agency_subtitle, 160),
      tagline: cleanText(incoming.tagline ?? current.tagline, 300),
      logo_url: cleanText(incoming.logo_url ?? current.logo_url, 300) || '/images/logo.png',
      currency: cleanText(incoming.currency ?? current.currency, 16) || 'DZD',
      show_prices: incoming.show_prices !== undefined ? Boolean(incoming.show_prices) : current.show_prices,
      contact_email: cleanText(incoming.contact_email ?? current.contact_email, 180),
      contact_phone: cleanText(incoming.contact_phone ?? current.contact_phone, 60),
      contact_whatsapp: cleanText(incoming.contact_whatsapp ?? current.contact_whatsapp, 60),
      contact_address: cleanText(incoming.contact_address ?? current.contact_address, 260),
      opening_hours: cleanText(incoming.opening_hours ?? current.opening_hours, 180),
      social_facebook: cleanText(incoming.social_facebook ?? current.social_facebook, 300),
      social_instagram: cleanText(incoming.social_instagram ?? current.social_instagram, 300),
      social_linkedin: cleanText(incoming.social_linkedin ?? current.social_linkedin, 300),
      social_tiktok: cleanText(incoming.social_tiktok ?? current.social_tiktok, 300),
      social_youtube: cleanText(incoming.social_youtube ?? current.social_youtube, 300),
      footer_about: cleanMultiline(incoming.footer_about ?? current.footer_about, 600),
      copyright_text: cleanText(incoming.copyright_text ?? current.copyright_text, 200),
      legal_entity: cleanText(incoming.legal_entity ?? current.legal_entity, 180),
      legal_registration: cleanText(incoming.legal_registration ?? current.legal_registration, 180),
      legal_publisher: cleanText(incoming.legal_publisher ?? current.legal_publisher, 180),
      legal_content: cleanMultiline(incoming.legal_content ?? current.legal_content, 6000),
    };

    setKv(db, 'settings', updated);
    logAudit(db, {
      user: req.user,
      action: 'UPDATE_SETTINGS',
      entityType: 'settings',
      details: 'Mise à jour des paramètres du site',
      req,
    });
    res.json({ settings: updated, message: 'Paramètres enregistrés.' });
  });

  router.put('/content', (req, res) => {
    const current = { ...DEFAULT_CONTENT, ...getKv(db, 'content', {}) };
    const incoming = req.body || {};

    if (incoming.hero_image !== undefined && !isSafeUrl(incoming.hero_image)) {
      return res.status(400).json({ error: 'URL d’image hero invalide.' });
    }
    if (incoming.about_image !== undefined && !isSafeUrl(incoming.about_image)) {
      return res.status(400).json({ error: 'URL d’image à propos invalide.' });
    }

    const updated = {
      ...current,
      hero_eyebrow: cleanText(incoming.hero_eyebrow ?? current.hero_eyebrow, 120),
      hero_title: cleanText(incoming.hero_title ?? current.hero_title, 260),
      hero_subtitle: cleanMultiline(incoming.hero_subtitle ?? current.hero_subtitle, 600),
      hero_primary_cta: cleanText(incoming.hero_primary_cta ?? current.hero_primary_cta, 80),
      hero_secondary_cta: cleanText(incoming.hero_secondary_cta ?? current.hero_secondary_cta, 80),
      hero_image: cleanText(incoming.hero_image ?? current.hero_image, 300),
      hero_caption_title: cleanText(incoming.hero_caption_title ?? current.hero_caption_title, 120),
      hero_caption_text: cleanText(incoming.hero_caption_text ?? current.hero_caption_text, 260),
      poles_eyebrow: cleanText(incoming.poles_eyebrow ?? current.poles_eyebrow, 80),
      poles_title: cleanText(incoming.poles_title ?? current.poles_title, 200),
      poles_subtitle: cleanMultiline(incoming.poles_subtitle ?? current.poles_subtitle, 400),
      featured_eyebrow: cleanText(incoming.featured_eyebrow ?? current.featured_eyebrow, 80),
      featured_title: cleanText(incoming.featured_title ?? current.featured_title, 200),
      featured_subtitle: cleanMultiline(incoming.featured_subtitle ?? current.featured_subtitle, 400),
      methodology_eyebrow: cleanText(incoming.methodology_eyebrow ?? current.methodology_eyebrow, 80),
      methodology_title: cleanText(incoming.methodology_title ?? current.methodology_title, 200),
      methodology_subtitle: cleanMultiline(incoming.methodology_subtitle ?? current.methodology_subtitle, 400),
      about_eyebrow: cleanText(incoming.about_eyebrow ?? current.about_eyebrow, 80),
      about_title: cleanText(incoming.about_title ?? current.about_title, 200),
      about_lead: cleanMultiline(incoming.about_lead ?? current.about_lead, 800),
      about_body: cleanMultiline(incoming.about_body ?? current.about_body, 3000),
      about_mission: cleanMultiline(incoming.about_mission ?? current.about_mission, 600),
      about_vision: cleanMultiline(incoming.about_vision ?? current.about_vision, 600),
      about_image: cleanText(incoming.about_image ?? current.about_image, 300),
      testimonials_eyebrow: cleanText(incoming.testimonials_eyebrow ?? current.testimonials_eyebrow, 80),
      testimonials_title: cleanText(incoming.testimonials_title ?? current.testimonials_title, 200),
      cta_eyebrow: cleanText(incoming.cta_eyebrow ?? current.cta_eyebrow, 80),
      cta_title: cleanText(incoming.cta_title ?? current.cta_title, 200),
      cta_subtitle: cleanMultiline(incoming.cta_subtitle ?? current.cta_subtitle, 400),
      cta_button: cleanText(incoming.cta_button ?? current.cta_button, 80),
    };

    if (Array.isArray(incoming.metrics)) {
      updated.metrics = incoming.metrics
        .map((m) => ({ value: cleanText(m?.value || '', 40), label: cleanText(m?.label || '', 120) }))
        .filter((m) => m.value && m.label)
        .slice(0, 6);
    }
    if (Array.isArray(incoming.methodology_steps)) {
      updated.methodology_steps = incoming.methodology_steps
        .map((s, idx) => ({
          number: cleanText(s?.number || String(idx + 1).padStart(2, '0'), 10),
          title: cleanText(s?.title || '', 120),
          description: cleanMultiline(s?.description || '', 300),
        }))
        .filter((s) => s.title)
        .slice(0, 6);
    }
    if (Array.isArray(incoming.about_values)) {
      updated.about_values = incoming.about_values
        .map((v) => ({ title: cleanText(v?.title || '', 120), description: cleanMultiline(v?.description || '', 400) }))
        .filter((v) => v.title)
        .slice(0, 6);
    }

    setKv(db, 'content', updated);
    logAudit(db, {
      user: req.user,
      action: 'UPDATE_CONTENT',
      entityType: 'content',
      details: 'Mise à jour des contenus éditoriaux',
      req,
    });
    res.json({ content: updated, message: 'Contenu enregistré.' });
  });

  // ---------------- SECURITY & AUDIT ----------------
  router.get('/audit-logs', (_req, res) => {
    const rows = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 120').all();
    res.json({ logs: rows });
  });

  router.get('/admins', (_req, res) => {
    const rows = db.prepare("SELECT * FROM users WHERE role = 'ADMIN' ORDER BY created_at ASC").all();
    res.json({ admins: rows.map(sanitizeUser) });
  });

  router.post('/admins', (req, res) => {
    const name = cleanText(req.body?.name || '', 140);
    const email = cleanText(req.body?.email || '', 180).toLowerCase();
    const password = String(req.body?.password || '');

    if (name.length < 2 || !isValidEmail(email) || password.length < 10) {
      return res.status(400).json({ error: 'Nom, e-mail valide et mot de passe d’au moins 10 caractères requis.' });
    }
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      return res.status(409).json({ error: 'Cette adresse e-mail est déjà utilisée.' });
    }
    const now = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, phone, organization, is_active, must_change_password, created_at, updated_at)
      VALUES (?, ?, ?, 'ADMIN', '', 'MASTER LEARNING AGENCY', 1, 0, ?, ?)
    `).run(name, email, hashPassword(password), now, now);

    const created = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    logAudit(db, {
      user: req.user,
      action: 'CREATE_ADMIN',
      entityType: 'user',
      entityId: created.id,
      details: email,
      req,
    });
    res.status(201).json({ admin: sanitizeUser(created) });
  });

  return router;
}

module.exports = { createAdminRouter };
