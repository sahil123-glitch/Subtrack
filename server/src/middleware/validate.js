/**
 * validate({ body, query, params }): checks each part of the request against a Zod schema.
 *
 * On success the parsed (trimmed, coerced, unknown-keys-stripped) values are stored on
 * req.valid, and controllers read only from there. On failure the ZodError goes to the
 * error handler, which answers 400 VALIDATION_ERROR with per-field details.
 */
const REQUEST_PARTS = ['params', 'query', 'body'];

const validate = (schemas) => (req, _res, next) => {
  req.valid = {};
  for (const part of REQUEST_PARTS) {
    const schema = schemas[part];
    if (!schema) continue;

    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) return next(result.error);
    req.valid[part] = result.data;
  }
  return next();
};

module.exports = validate;
