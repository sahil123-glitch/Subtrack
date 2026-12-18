const { ZodError } = require('zod');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const ApiError = require('../utils/ApiError');
const env = require('../config/env');

/**
 * Translate the errors our libraries throw into ApiErrors.
 * Returns null for anything unexpected, which becomes a 500.
 */
function toApiError(err) {
  if (err instanceof ApiError) return err;

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed', details);
  }

  if (err instanceof mongoose.Error.CastError) {
    return new ApiError(400, 'INVALID_ID', `Invalid value for ${err.path}`);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new ApiError(400, 'VALIDATION_ERROR', 'Data validation failed', details);
  }

  // MongoDB unique index violation, e.g. two users registering the same email at once.
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'value';
    return ApiError.conflict(`A record with this ${field} already exists`);
  }

  // TokenExpiredError extends JsonWebTokenError, so check it first.
  if (err instanceof jwt.TokenExpiredError) {
    return ApiError.unauthorized('Your session has expired, please log in again');
  }
  if (err instanceof jwt.JsonWebTokenError) {
    return ApiError.unauthorized('Invalid session, please log in again');
  }

  // Errors raised by express.json() (body-parser).
  if (err?.type === 'entity.parse.failed') {
    return new ApiError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  if (err?.type === 'entity.too.large') {
    return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }

  return null;
}

/**
 * Central error handler: every error in the app ends here and leaves as
 * { error: { code, message, details? } }.
 */
// Express recognises error middleware by its 4 parameters, so `_next` must stay.
function errorHandler(err, _req, res, _next) {
  const known = toApiError(err);

  if (!known && !env.isTest) {
    console.error(err);
  }

  const apiError = known ?? new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong');
  const body = { error: { code: apiError.code, message: apiError.message } };
  if (apiError.details) body.error.details = apiError.details;
  // Stack traces help locally but must never leak in production.
  if (!known && !env.isProduction) body.error.stack = err.stack;

  res.status(apiError.statusCode).json(body);
}

module.exports = errorHandler;
module.exports.toApiError = toApiError;
