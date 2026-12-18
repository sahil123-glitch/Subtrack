const { Router } = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const subscriptionRoutes = require('./subscription.routes');
const statsRoutes = require('./stats.routes');

// All API routes are mounted here under /api.
const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/stats', statsRoutes);

module.exports = router;
