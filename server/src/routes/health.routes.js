const { Router } = require('express');
const mongoose = require('mongoose');

const router = Router();

const DB_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

// GET /api/health: is the API up, and can it reach MongoDB?
router.get('/', (_req, res) => {
  const db = DB_STATES[mongoose.connection.readyState] ?? 'unknown';
  const healthy = db === 'connected';
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    db,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

module.exports = router;
