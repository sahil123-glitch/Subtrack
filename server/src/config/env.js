const path = require('path');
const { z } = require('zod');

// Load server/.env if present. Real environment variables always win.
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const EXAMPLE_JWT_SECRET = 'change-me-to-a-long-random-string';

const envSchema = z
  .object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_DAYS: z.coerce.number().int().positive().default(7),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  })
  // Deploying with the placeholder from .env.example would let anyone forge sessions.
  .refine((env) => !(env.NODE_ENV === 'production' && env.JWT_SECRET === EXAMPLE_JWT_SECRET), {
    path: ['JWT_SECRET'],
    message: 'Set a real JWT_SECRET in production (the .env.example value is public)',
  });

const parsed = envSchema.safeParse(process.env);

// Fail fast: a misconfigured server should not start at all.
if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === 'production',
  isTest: parsed.data.NODE_ENV === 'test',
  // Browsers send Origin without a trailing slash, so "https://app.example.com/" is normalised.
  clientOrigins: parsed.data.CLIENT_ORIGIN.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean),
};

module.exports = env;
