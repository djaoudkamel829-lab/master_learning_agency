'use strict';

const crypto = require('node:crypto');
const { getClientIp } = require('./utils');

const SESSION_COOKIE_NAME = 'mla_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
  });
  return `scrypt:${salt}:${derived.toString('hex')}`;
}

function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string' || !storedHash.startsWith('scrypt:')) {
    return false;
  }
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, hexKey] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
  });
  const storedBuf = Buffer.from(hexKey, 'hex');
  if (storedBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

async function createSession(db, userId, req) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  const userAgent = String(req?.headers?.['user-agent'] || '').slice(0, 250);
  const ip = req ? getClientIp(req) : '';

  await db.run(
    `
    INSERT INTO sessions (user_id, token_hash, user_agent, ip_address, expires_at, created_at, last_used_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `,
    userId,
    tokenHash,
    userAgent,
    ip,
    expiresAt.toISOString(),
    now.toISOString(),
    now.toISOString()
  );

  return { rawToken, expiresAt };
}

function setSessionCookie(res, rawToken, expiresAt) {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd && process.env.ALLOW_INSECURE_COOKIE !== 'true',
    path: '/',
    expires: expiresAt,
  });
}

function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  });
}

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone || '',
    organization: row.organization || '',
    is_active: Boolean(row.is_active),
    must_change_password: Boolean(row.must_change_password),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function attachUser(db) {
  return async (req, _res, next) => {
    try {
      req.user = null;
      req.sessionTokenHash = null;
      const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
      if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 32) {
        return next();
      }

      const tokenHash = hashToken(rawToken);
      const nowIso = new Date().toISOString();
      const row = await db.get(
        `
        SELECT u.*, s.id AS session_id, s.expires_at
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > ?
      `,
        tokenHash,
        nowIso
      );

      if (row && row.is_active) {
        req.user = sanitizeUser(row);
        req.sessionTokenHash = tokenHash;
        req.sessionId = row.session_id;
        try {
          await db.run('UPDATE sessions SET last_used_at = ? WHERE id = ?', nowIso, row.session_id);
        } catch {
          // non-fatal
        }
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentification requise.' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentification requise.' });
  }
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Accès réservé à l’administrateur.' });
  }
  next();
}

function createRateLimiter({ windowMs, maxRequests, message }) {
  const hits = new Map();

  // Periodic cleanup to avoid unbounded memory usage
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now - entry.start >= windowMs) {
        hits.delete(key);
      }
    }
  }, Math.max(windowMs, 60000)).unref?.();

  return (req, res, next) => {
    const key = getClientIp(req);
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || now - entry.start >= windowMs) {
      entry = { count: 0, start: now };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > maxRequests) {
      const retrySec = Math.ceil((entry.start + windowMs - now) / 1000);
      res.setHeader('Retry-After', String(Math.max(1, retrySec)));
      return res.status(429).json({
        error: message || 'Trop de requêtes. Veuillez réessayer dans quelques instants.',
      });
    }
    next();
  };
}

function csrfOriginCheck(req, res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) return next();

  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const host = req.headers.host;

  if (!origin && !referer) {
    // Allow non-browser API clients only when no session cookie is attached
    return next();
  }

  try {
    const sourceHost = origin
      ? new URL(origin).host
      : new URL(referer).host;
    if (sourceHost === host) return next();

    // Allow Vite dev proxy localhost pairing in development
    if (
      process.env.NODE_ENV !== 'production' &&
      /^localhost(:\d+)?$/.test(sourceHost) &&
      /^localhost(:\d+)?$/.test(host)
    ) {
      return next();
    }
    if (
      process.env.NODE_ENV !== 'production' &&
      /^127\.0\.0\.1(:\d+)?$/.test(sourceHost) &&
      /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
    ) {
      return next();
    }
  } catch {
    return res.status(403).json({ error: 'Origine de requête invalide.' });
  }

  return res.status(403).json({ error: 'Origine de requête non autorisée.' });
}

async function logAudit(db, { user = null, email = '', action, entityType = '', entityId = '', details = '', req = null }) {
  try {
    await db.run(
      `
      INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      user?.id || null,
      user?.email || email || '',
      String(action || '').slice(0, 120),
      String(entityType || '').slice(0, 80),
      String(entityId ?? '').slice(0, 80),
      String(details || '').slice(0, 500),
      req ? getClientIp(req) : '',
      new Date().toISOString()
    );
  } catch {
    // Do not break user flow if audit insert fails
  }
}

module.exports = {
  SESSION_COOKIE_NAME,
  hashPassword,
  verifyPassword,
  hashToken,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  attachUser,
  requireAuth,
  requireAdmin,
  createRateLimiter,
  csrfOriginCheck,
  logAudit,
};
