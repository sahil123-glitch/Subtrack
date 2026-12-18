// Mirrors server/src/constants.js. The API validates these too.
export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];
export const CATEGORIES = ['Cloud', 'SaaS', 'DevTools', 'Entertainment', 'Utilities', 'Other'];
export const BILLING_CYCLES = ['monthly', 'quarterly', 'yearly'];
export const STATUSES = ['active', 'paused', 'cancelled'];

export const SORT_LABELS = {
  renewal: 'Renewal date (soonest)',
  '-renewal': 'Renewal date (latest)',
  '-cost': 'Cost (highest)',
  cost: 'Cost (lowest)',
  name: 'Name (A-Z)',
  newest: 'Recently added',
};
