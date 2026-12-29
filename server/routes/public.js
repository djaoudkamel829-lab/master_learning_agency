'use strict';

const express = require('express');
const crypto = require('node:crypto');
const { getKv, hydrateService } = require('../db');
const { createRateLimiter, logAudit } = require('../auth');
const {
  cleanText,
  cleanMultiline,
  isValidEmail,
  parseIntSafe,
  getClientIp,
  asyncHandler,
} = require('../utils');

function generateReference() {
  const d = new Date();
  const y = d.getFullYear().toString().slice(-2);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `MLA-${y}${m}${day}-${rand}`;
}

function createPublicRouter(db) {
  const router = express.Router();

  const requestLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 15,
    message: 'Trop de demandes envoyées depuis cette adresse. Veuillez patienter quelques minutes.',
  });

  const messageLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 10,
    message: 'Trop de messages envoyés. Veuillez patienter quelques minutes.',
  });

  // Combined bootstrap payload for public site
  router.get(
    '/bootstrap',
    asyncHandler(async (_req, res) => {
      const [settings, content, categories, featuredRows, testimonials, faqs] = await Promise.all([
        getKv(db, 'settings', {}),
        getKv(db, 'content', {}),
        db.all(`
          SELECT c.*, COUNT(s.id) AS service_count
          FROM categories c
          LEFT JOIN services s ON s.category_id = c.id AND s.is_active = 1
          WHERE c.is_active = 1
          GROUP BY c.id
          ORDER BY c.sort_order ASC, c.id ASC
        `),
        db.all(`
          SELECT s.*, c.name AS category_name, c.slug AS category_slug
          FROM services s
          LEFT JOIN categories c ON c.id = s.category_id
          WHERE s.is_active = 1 AND s.is_featured = 1
          ORDER BY s.sort_order ASC, s.id ASC
          LIMIT 6
        `),
        db.all(`
          SELECT id, author_name, author_role, organization, quote, service_label, rating
          FROM testimonials
          WHERE is_active = 1
          ORDER BY sort_order ASC, id DESC
        `),
        db.all(`
          SELECT id, question, answer, sort_order
          FROM faqs
          WHERE is_active = 1
          ORDER BY sort_order ASC, id ASC
        `),
      ]);

      res.json({
        settings,
        content,
        categories: categories.map((c) => ({ ...c, service_count: Number(c.service_count || 0) })),
        featuredServices: featuredRows.map(hydrateService),
        testimonials,
        faqs,
      });
    })
  );

  // Public services catalog with search & filters
  router.get(
    '/services',
    asyncHandler(async (req, res) => {
      const search = cleanText(String(req.query.q || ''), 120).toLowerCase();
      const categorySlug = cleanText(String(req.query.category || ''), 100);
      const formatFilter = cleanText(String(req.query.format || ''), 80).toLowerCase();

      let sql = `
        SELECT s.*, c.name AS category_name, c.slug AS category_slug
        FROM services s
        LEFT JOIN categories c ON c.id = s.category_id
        WHERE s.is_active = 1
      `;
      const params = [];

      if (categorySlug && categorySlug !== 'all') {
        sql += ' AND c.slug = ?';
        params.push(categorySlug);
      }

      if (search) {
        sql += " AND (LOWER(s.title) LIKE ? OR LOWER(s.short_description) LIKE ? OR LOWER(s.full_description) LIKE ? OR LOWER(COALESCE(c.name, '')) LIKE ?)";
        const like = `%${search}%`;
        params.push(like, like, like, like);
      }

      if (formatFilter && formatFilter !== 'all') {
        sql += ' AND LOWER(s.format) LIKE ?';
        params.push(`%${formatFilter}%`);
      }

      sql += ' ORDER BY s.sort_order ASC, s.id ASC';

      const rows = await db.all(sql, ...params);
      res.json({ services: rows.map(hydrateService) });
    })
  );

  // Single public service detail
  router.get(
    '/services/:slug',
    asyncHandler(async (req, res) => {
      const slug = cleanText(req.params.slug, 120);
      const row = await db.get(
        `
        SELECT s.*, c.name AS category_name, c.slug AS category_slug
        FROM services s
        LEFT JOIN categories c ON c.id = s.category_id
        WHERE s.slug = ? AND s.is_active = 1
      `,
        slug
      );

      if (!row) {
        return res.status(404).json({ error: 'Prestation introuvable.' });
      }

      const relatedRows = await db.all(
        `
        SELECT s.*, c.name AS category_name, c.slug AS category_slug
        FROM services s
        LEFT JOIN categories c ON c.id = s.category_id
        WHERE s.is_active = 1 AND s.id != ? AND (s.category_id = ? OR s.is_featured = 1)
        ORDER BY CASE WHEN s.category_id = ? THEN 0 ELSE 1 END, s.sort_order ASC
        LIMIT 3
      `,
        row.id,
        row.category_id,
        row.category_id
      );

      res.json({
        service: hydrateService(row),
        related: relatedRows.map(hydrateService),
      });
    })
  );

  // Anonymous analytics page view tracking
  router.post(
    '/track',
    asyncHandler(async (req, res) => {
      const pathValue = cleanText(req.body?.path || '/', 200);
      if (!pathValue.startsWith('/') || pathValue.startsWith('/admin') || pathValue.startsWith('/api')) {
        return res.json({ ok: true });
      }
      const serviceId = req.body?.service_id ? parseIntSafe(req.body.service_id, 0, 1, 999999) : null;
      const ip = getClientIp(req);
      const ua = String(req.headers['user-agent'] || '').slice(0, 160);
      const daySalt = new Date().toISOString().slice(0, 10);
      const visitorHash = crypto
        .createHash('sha256')
        .update(`${daySalt}:${ip}:${ua}`)
        .digest('hex')
        .slice(0, 24);

      try {
        await db.run(
          `
          INSERT INTO page_views (path, service_id, visitor_hash, created_at)
          VALUES (?, ?, ?, ?)
        `,
          pathValue,
          serviceId || null,
          visitorHash,
          new Date().toISOString()
        );

        if (serviceId) {
          await db.run('UPDATE services SET views_count = views_count + 1 WHERE id = ? AND is_active = 1', serviceId);
        }
      } catch {
        // ignore tracking errors
      }

      res.json({ ok: true });
    })
  );

  // Public direct service request (guest or authenticated client)
  router.post(
    '/requests',
    requestLimiter,
    asyncHandler(async (req, res) => {
      const serviceId = req.body?.service_id ? parseIntSafe(req.body.service_id, 0, 1, 999999) : null;
      let serviceTitle = cleanText(req.body?.service_title || '', 180);

      if (serviceId) {
        const svc = await db.get('SELECT id, title FROM services WHERE id = ? AND is_active = 1', serviceId);
        if (!svc) {
          return res.status(400).json({ error: 'Le service sélectionné n’est plus disponible.' });
        }
        serviceTitle = svc.title;
      }

      if (!serviceTitle) {
        serviceTitle = 'Demande d’accompagnement général';
      }

      const fullName = cleanText(req.body?.full_name || req.user?.name || '', 140);
      const email = cleanText(req.body?.email || req.user?.email || '', 180).toLowerCase();
      const phone = cleanText(req.body?.phone || req.user?.phone || '', 40);
      const organization = cleanText(req.body?.organization || req.user?.organization || '', 140);
      const preferredFormat = cleanText(req.body?.preferred_format || '', 80);
      const participants = parseIntSafe(req.body?.participants, 1, 1, 500);
      const message = cleanMultiline(req.body?.message || '', 3000);

      if (fullName.length < 2) {
        return res.status(400).json({ error: 'Veuillez renseigner votre nom complet.' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Veuillez renseigner une adresse e-mail valide.' });
      }
      if (!phone || phone.length < 6) {
        return res.status(400).json({ error: 'Veuillez renseigner un numéro de téléphone valide.' });
      }

      const now = new Date().toISOString();
      let reference = generateReference();
      for (let i = 0; i < 4; i++) {
        const exists = await db.get('SELECT id FROM service_requests WHERE reference = ?', reference);
        if (!exists) break;
        reference = generateReference();
      }

      const result = await db.run(
        `
        INSERT INTO service_requests (
          reference, service_id, service_title, user_id, full_name, email, phone,
          organization, preferred_format, participants, message, status,
          admin_notes, client_response, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '', '', ?, ?)
      `,
        reference,
        serviceId || null,
        serviceTitle,
        req.user ? req.user.id : null,
        fullName,
        email,
        phone,
        organization,
        preferredFormat,
        participants,
        message,
        now,
        now
      );

      await logAudit(db, {
        user: req.user,
        email,
        action: 'CREATE_REQUEST',
        entityType: 'service_request',
        entityId: result.lastInsertRowid,
        details: `${reference} - ${serviceTitle}`,
        req,
      });

      res.status(201).json({
        ok: true,
        request: {
          id: Number(result.lastInsertRowid),
          reference,
          service_title: serviceTitle,
          status: 'new',
          created_at: now,
        },
        message: 'Votre demande a bien été enregistrée. Notre équipe vous contactera rapidement.',
      });
    })
  );

  // Public contact message form
  router.post(
    '/messages',
    messageLimiter,
    asyncHandler(async (req, res) => {
      const fullName = cleanText(req.body?.full_name || '', 140);
      const email = cleanText(req.body?.email || '', 180).toLowerCase();
      const phone = cleanText(req.body?.phone || '', 40);
      const subject = cleanText(req.body?.subject || 'Demande d’information', 180);
      const message = cleanMultiline(req.body?.message || '', 4000);

      if (fullName.length < 2) {
        return res.status(400).json({ error: 'Veuillez renseigner votre nom complet.' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Veuillez renseigner une adresse e-mail valide.' });
      }
      if (message.length < 10) {
        return res.status(400).json({ error: 'Votre message doit contenir au moins 10 caractères.' });
      }

      const now = new Date().toISOString();
      const result = await db.run(
        `
        INSERT INTO contact_messages (full_name, email, phone, subject, message, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'unread', ?)
      `,
        fullName,
        email,
        phone,
        subject,
        message,
        now
      );

      res.status(201).json({
        ok: true,
        id: Number(result.lastInsertRowid),
        message: 'Votre message a bien été transmis. Merci de nous avoir contactés.',
      });
    })
  );

  return router;
}

module.exports = { createPublicRouter };
