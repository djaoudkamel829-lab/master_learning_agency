'use strict';

const express = require('express');
const { requireAuth } = require('../auth');
const { asyncHandler } = require('../utils');

function createClientRouter(db) {
  const router = express.Router();
  router.use(requireAuth);

  router.get(
    '/requests',
    asyncHandler(async (req, res) => {
      const rows = await db.all(
        `
      SELECT r.id, r.reference, r.service_id, r.service_title, r.preferred_format,
             r.participants, r.message, r.quoted_price, r.status, r.client_response,
             r.created_at, r.updated_at, s.slug AS service_slug
      FROM service_requests r
      LEFT JOIN services s ON s.id = r.service_id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
    `,
        req.user.id
      );

      const summary = {
        total: rows.length,
        pending: rows.filter((r) => ['new', 'in_review', 'quoted'].includes(r.status)).length,
        confirmed: rows.filter((r) => ['confirmed', 'completed'].includes(r.status)).length,
      };

      res.json({ requests: rows, summary });
    })
  );

  return router;
}

module.exports = { createClientRouter };
