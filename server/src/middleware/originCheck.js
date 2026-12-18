const ApiError = require('../utils/ApiError');
const env = require('../config/env');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF protection. CORS only stops other sites from *reading* our responses; the browser
 * still sends their requests, with our cookie when SameSite=None (needed in production).
 * So state-changing requests from a browser must come from one of our own frontends.
 * Requests without an Origin header (curl, Postman, server-to-server) aren't sent by a
 * browser on someone else's behalf, so they are allowed.
 */
function originCheck(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('Origin');
  if (origin && !env.clientOrigins.includes(origin)) {
    return next(new ApiError(403, 'FORBIDDEN_ORIGIN', 'Requests from this origin are not allowed'));
  }
  return next();
}

module.exports = originCheck;
