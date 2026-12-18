const ApiError = require('../utils/ApiError');
const { AUTH_COOKIE } = require('../utils/authCookie');
const { verifyToken } = require('../services/auth.service');

/**
 * Protects a route: reads the JWT from the httpOnly cookie and sets req.user = { id }.
 * An expired or tampered token throws a JWT error, which the error handler maps to 401.
 */
function requireAuth(req, _res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return next(ApiError.unauthorized());

  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub };
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = requireAuth;
