const { Router } = require('express');

const requireAuth = require('../middleware/auth');
const controller = require('../controllers/stats.controller');

const router = Router();

router.get('/summary', requireAuth, controller.summary);

module.exports = router;
