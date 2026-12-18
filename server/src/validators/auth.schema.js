const { z } = require('zod');
const { CURRENCIES } = require('../constants');

const email = z.string().trim().toLowerCase().email('Enter a valid email address');

const registerSchema = {
  body: z.object({
    name: z.string().trim().min(1, 'Name is required').max(80, 'Name is too long'),
    email,
    // bcrypt only uses the first 72 bytes, so longer passwords are rejected rather than truncated.
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be at most 72 characters'),
    currency: z.enum(CURRENCIES).optional(),
  }),
};

const loginSchema = {
  body: z.object({
    email,
    password: z.string().min(1, 'Password is required'),
  }),
};

module.exports = { registerSchema, loginSchema };
