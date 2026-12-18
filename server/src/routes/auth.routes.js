const { Router } = require('express');
const rateLimit = require('express-rate-limit');

const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const { registerSchema, loginSchema } = require('../validators/auth.schema');
const controller = require('../controllers/auth.controller');

// Slows down password guessing: 20 attempts per IP per 15 minutes.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.isTest,
  handler: (_req, _res, next) =>
    next(new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many attempts, please try again later')),
});

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), controller.register);
router.post('/login', authLimiter, validate(loginSchema), controller.login);
router.post('/logout', controller.logout);
router.get('/me', requireAuth, controller.me);

module.exports = router;
