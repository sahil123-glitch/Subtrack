// Shared by the Mongoose models and the Zod validators, so both stay in sync.

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];

const CATEGORIES = ['Cloud', 'SaaS', 'DevTools', 'Entertainment', 'Utilities', 'Other'];

const BILLING_CYCLES = ['monthly', 'quarterly', 'yearly'];

const STATUSES = ['active', 'paused', 'cancelled'];

// ?sort=<key> on GET /api/subscriptions. _id is a tiebreaker so pages are stable.
const SORT_OPTIONS = {
  renewal: { nextRenewalDate: 1, _id: 1 },
  '-renewal': { nextRenewalDate: -1, _id: 1 },
  cost: { cost: 1, _id: 1 },
  '-cost': { cost: -1, _id: 1 },
  name: { name: 1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
};

module.exports = { CURRENCIES, CATEGORIES, BILLING_CYCLES, STATUSES, SORT_OPTIONS };
