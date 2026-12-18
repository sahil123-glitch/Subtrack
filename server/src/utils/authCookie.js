const env = require('../config/env');

const AUTH_COOKIE = 'subtrack_token';
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * httpOnly: JavaScript in the browser can't read the token (protects against XSS theft).
 * In production the client and API are usually on different domains, which requires
 * SameSite=None, and browsers only accept that together with Secure (HTTPS).
 * In development the Vite proxy makes requests same-origin, so Lax is enough.
 */
function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  };
}

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE, token, { ...cookieOptions(), maxAge: env.JWT_EXPIRES_DAYS * DAY_MS });
}

function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, cookieOptions());
}

module.exports = { AUTH_COOKIE, setAuthCookie, clearAuthCookie };
