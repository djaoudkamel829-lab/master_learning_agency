'use strict';

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cookieParser = require('cookie-parser');

const { createDatabase } = require('./db');
const { attachUser, csrfOriginCheck } = require('./auth');
const { UPLOADS_DIR } = require('./upload');
const { createPublicRouter } = require('./routes/public');
const { createAuthRouter } = require('./routes/auth');
const { createClientRouter } = require('./routes/client');
const { createAdminRouter } = require('./routes/admin');

const PORT = Number(process.env.PORT || 3080);
const CLIENT_DIST = path.resolve(__dirname, '..', 'client', 'dist');

let dbInstance = null;
let dbInitPromise = null;
async function ensureDb() {
  if (dbInstance) return dbInstance;
  if (!dbInitPromise) {
    dbInitPromise = createDatabase().then((instance) => {
      dbInstance = instance;
      return instance;
    });
  }
  return dbInitPromise;
}

const db = {
  get: async (sql, ...params) => (await ensureDb()).get(sql, ...params),
  all: async (sql, ...params) => (await ensureDb()).all(sql, ...params),
  run: async (sql, ...params) => (await ensureDb()).run(sql, ...params),
  exec: async (sql) => (await ensureDb()).exec(sql),
};

const app = express();

// Hide Express fingerprint
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  );
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use(csrfOriginCheck);
app.use(attachUser(db));

// Safe static serving for uploaded images
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    dotfiles: 'deny',
    index: false,
    maxAge: '7d',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

// API Routes
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, status: 'operational' });
});

app.use('/api/public', createPublicRouter(db));
app.use('/api/auth', createAuthRouter(db));
app.use('/api/client', createClientRouter(db));
app.use('/api/admin', createAdminRouter(db));

// 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Point d’accès introuvable.' });
});

// Serve built React frontend
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.status(200).send('MASTER LEARNING AGENCY API active. Compilez le dossier client avec npm run build.');
  });
}

// Global error handler (never leaks stack traces)
app.use((err, _req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Format JSON invalide.' });
  }
  console.error('[server error]', err?.message || err);
  res.status(500).json({ error: 'Une erreur interne est survenue.' });
});

// Cleanup expired sessions on boot and hourly
async function purgeExpiredSessions() {
  try {
    await db.run('DELETE FROM sessions WHERE expires_at <= ?', new Date().toISOString());
  } catch {
    // ignore
  }
}

if (!process.env.VERCEL) {
  purgeExpiredSessions();
  setInterval(purgeExpiredSessions, 60 * 60 * 1000).unref?.();
}

if (require.main === module) {
  ensureDb()
    .then(() => {
      app.listen(PORT, '127.0.0.1', () => {
        console.log(`MASTER LEARNING AGENCY running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('[db init error]', err);
      process.exit(1);
    });
}

module.exports = app;
