/**
 * Express 4 does not catch rejected promises from async handlers.
 * Wrapping a handler forwards any rejection to next(), so it reaches the error handler
 * instead of crashing the process or leaving the request hanging.
 */
const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

module.exports = asyncHandler;
