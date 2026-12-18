const { z } = require('zod');
const { CATEGORIES, BILLING_CYCLES, STATUSES, SORT_OPTIONS } = require('../constants');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const idParams = z.object({ id: objectId });

// Dates travel as "YYYY-MM-DD" and are stored as UTC midnight, so there are no timezone shifts.
const dateOnly = z
  .string()
  .date('Use the format YYYY-MM-DD')
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

const optionalText = (max) => z.string().trim().max(max, `Must be at most ${max} characters`);

// Only web links. z.string().url() alone accepts any scheme, including
// "javascript:alert(1)", which would be stored XSS once rendered as a link.
function isHttpUrl(value) {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

const subscriptionFields = {
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
  provider: optionalText(100).optional(),
  category: z.enum(CATEGORIES).optional(),
  cost: z
    .number({ invalid_type_error: 'Cost must be a number', required_error: 'Cost is required' })
    .min(0, 'Cost cannot be negative')
    .max(1_000_000, 'Cost is unrealistically high'),
  billingCycle: z.enum(BILLING_CYCLES, { required_error: 'Billing cycle is required' }),
  nextRenewalDate: dateOnly,
  status: z.enum(STATUSES).optional(),
  owner: optionalText(80).optional(),
  notes: optionalText(500).optional(),
  // '' clears the link.
  url: optionalText(300)
    .refine((value) => value === '' || isHttpUrl(value), 'Enter a valid http(s) URL')
    .optional(),
};

// Unknown keys (e.g. `user`, `_id`) are stripped by Zod, so a client can't
// reassign a subscription to someone else (mass assignment).
const createSubscriptionSchema = {
  body: z.object(subscriptionFields),
};

const updateSubscriptionSchema = {
  params: idParams,
  body: z
    .object(subscriptionFields)
    .partial()
    .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update'),
};

const idParamSchema = { params: idParams };

const listSubscriptionsSchema = {
  query: z.object({
    q: z.string().trim().max(100).optional(),
    status: z.enum(STATUSES).optional(),
    category: z.enum(CATEGORIES).optional(),
    sort: z.enum(Object.keys(SORT_OPTIONS)).default('renewal'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  }),
};

module.exports = {
  createSubscriptionSchema,
  updateSubscriptionSchema,
  idParamSchema,
  listSubscriptionsSchema,
};
