'use strict';

const express = require('express');
const {
  hashPassword,
  verifyPassword,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  requireAuth,
  createRateLimiter,
  logAudit,
} = require('../auth');
const { cleanText, isValidEmail } = require('../utils');

function createAuthRouter(db) {
  const router = express.Router();

  const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 12,
    message: 'Trop de tentatives de connexion. Compte temporairement limité pendant 15 minutes.',
  });

  const registerLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    maxRequests: 10,
    message: 'Trop de créations de compte depuis cette adresse. Veuillez réessayer plus tard.',
  });

  router.get('/me', (req, res) => {
    res.json({ user: req.user || null });
  });

  router.post('/register', registerLimiter, (req, res) => {
    const name = cleanText(req.body?.name || '', 140);
    const email = cleanText(req.body?.email || '', 180).toLowerCase();
    const phone = cleanText(req.body?.phone || '', 40);
    const organization = cleanText(req.body?.organization || '', 140);
    const password = String(req.body?.password || '');

    if (name.length < 2) {
      return res.status(400).json({ error: 'Veuillez renseigner votre nom complet.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Adresse e-mail invalide.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'Un compte existe déjà avec cette adresse e-mail.' });
    }

    const now = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, phone, organization, is_active, must_change_password, created_at, updated_at)
      VALUES (?, ?, ?, 'CLIENT', ?, ?, 1, 0, ?, ?)
    `).run(name, email, hashPassword(password), phone, organization, now, now);

    const userId = Number(result.lastInsertRowid);

    // Attach any previous guest requests matching this verified email
    try {
      db.prepare('UPDATE service_requests SET user_id = ? WHERE LOWER(email) = ? AND user_id IS NULL').run(userId, email);
    } catch {
      // non-fatal
    }

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const { rawToken, expiresAt } = createSession(db, userId, req);
    setSessionCookie(res, rawToken, expiresAt);

    logAudit(db, {
      user: sanitizeUser(userRow),
      action: 'REGISTER_CLIENT',
      entityType: 'user',
      entityId: userId,
      details: 'Création de compte client',
      req,
    });

    res.status(201).json({ user: sanitizeUser(userRow) });
  });

  router.post('/login', loginLimiter, (req, res) => {
    const email = cleanText(req.body?.email || '', 180).toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Veuillez saisir votre e-mail et votre mot de passe.' });
    }

    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!row || !verifyPassword(password, row.password_hash)) {
      logAudit(db, {
        email,
        action: 'LOGIN_FAILED',
        entityType: 'auth',
        details: 'Identifiants invalides',
        req,
      });
      return res.status(401).json({ error: 'E-mail ou mot de passe incorrect.' });
    }

    if (!row.is_active) {
      logAudit(db, {
        email,
        action: 'LOGIN_BLOCKED_INACTIVE',
        entityType: 'auth',
        details: 'Tentative sur compte désactivé',
        req,
      });
      return res.status(403).json({ error: 'Ce compte a été suspendu. Veuillez contacter l’agence.' });
    }

    const { rawToken, expiresAt } = createSession(db, row.id, req);
    setSessionCookie(res, rawToken, expiresAt);

    const safeUser = sanitizeUser(row);
    logAudit(db, {
      user: safeUser,
      action: 'LOGIN_SUCCESS',
      entityType: 'auth',
      details: `Connexion réussie (${row.role})`,
      req,
    });

    res.json({ user: safeUser });
  });

  router.post('/logout', (req, res) => {
    if (req.sessionTokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash);
    }
    if (req.user) {
      logAudit(db, {
        user: req.user,
        action: 'LOGOUT',
        entityType: 'auth',
        details: 'Déconnexion',
        req,
      });
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  router.put('/profile', requireAuth, (req, res) => {
    const name = cleanText(req.body?.name || '', 140);
    const phone = cleanText(req.body?.phone || '', 40);
    const organization = cleanText(req.body?.organization || '', 140);

    if (name.length < 2) {
      return res.status(400).json({ error: 'Le nom doit contenir au moins 2 caractères.' });
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE users SET name = ?, phone = ?, organization = ?, updated_at = ? WHERE id = ?').run(
      name,
      phone,
      organization,
      now,
      req.user.id
    );

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    logAudit(db, {
      user: req.user,
      action: 'UPDATE_PROFILE',
      entityType: 'user',
      entityId: req.user.id,
      details: 'Mise à jour du profil',
      req,
    });

    res.json({ user: sanitizeUser(updated), message: 'Profil mis à jour.' });
  });

  router.put('/password', requireAuth, (req, res) => {
    const currentPassword = String(req.body?.current_password || '');
    const newPassword = String(req.body?.new_password || '');
    const newEmail = req.body?.new_email ? cleanText(req.body.new_email, 180).toLowerCase() : null;

    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!row || !verifyPassword(currentPassword, row.password_hash)) {
      return res.status(401).json({ error: 'Mot de passe actuel incorrect.' });
    }

    if (newPassword && newPassword.length < 8) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
    }

    if (newEmail && newEmail !== row.email) {
      if (!isValidEmail(newEmail)) {
        return res.status(400).json({ error: 'Nouvelle adresse e-mail invalide.' });
      }
      const conflict = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(newEmail, req.user.id);
      if (conflict) {
        return res.status(409).json({ error: 'Cette adresse e-mail est déjà utilisée.' });
      }
    }

    if (!newPassword && (!newEmail || newEmail === row.email)) {
      return res.status(400).json({ error: 'Aucune modification à enregistrer.' });
    }

    const now = new Date().toISOString();
    const updatedEmail = newEmail || row.email;
    const updatedHash = newPassword ? hashPassword(newPassword) : row.password_hash;
    const updatedMustChange = newPassword ? 0 : row.must_change_password;

    db.prepare(`
      UPDATE users
      SET email = ?, password_hash = ?, must_change_password = ?, updated_at = ?
      WHERE id = ?
    `).run(updatedEmail, updatedHash, updatedMustChange, now, req.user.id);

    // Revoke all other sessions on credential change
    if (req.sessionId) {
      db.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?').run(req.user.id, req.sessionId);
    }

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    logAudit(db, {
      user: sanitizeUser(updated),
      action: 'UPDATE_CREDENTIALS',
      entityType: 'user',
      entityId: req.user.id,
      details: newPassword ? 'Changement de mot de passe (autres sessions révoquées)' : 'Changement d’adresse e-mail',
      req,
    });

    res.json({
      user: sanitizeUser(updated),
      message: 'Identifiants mis à jour avec succès. Les autres sessions ont été fermées.',
    });
  });

  router.get('/sessions', requireAuth, (req, res) => {
    const rows = db.prepare(`
      SELECT id, user_agent, ip_address, created_at, last_used_at, expires_at
      FROM sessions
      WHERE user_id = ? AND expires_at > ?
      ORDER BY last_used_at DESC
    `).all(req.user.id, new Date().toISOString());

    res.json({
      sessions: rows.map((s) => ({
        ...s,
        is_current: s.id === req.sessionId,
      })),
    });
  });

  router.delete('/sessions/others', requireAuth, (req, res) => {
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?').run(req.user.id, req.sessionId || -1);
    logAudit(db, {
      user: req.user,
      action: 'REVOKE_OTHER_SESSIONS',
      entityType: 'auth',
      details: 'Révocation des autres sessions actives',
      req,
    });
    res.json({ ok: true, message: 'Toutes les autres sessions ont été déconnectées.' });
  });

  return router;
}

module.exports = { createAuthRouter };
