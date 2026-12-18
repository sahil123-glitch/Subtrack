/**
 * Dates from the API are UTC midnight ("2027-01-15T00:00:00.000Z"), so they are always
 * formatted in UTC. Otherwise users west of UTC would see the day before.
 */
export function formatDate(isoString) {
  if (!isoString) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(isoString));
}

/** "2027-01-15T00:00:00.000Z" -> "2027-01-15", for <input type="date">. */
export function toDateInputValue(isoString) {
  return isoString ? isoString.slice(0, 10) : '';
}

export function formatCurrency(amount, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount ?? 0);
}

/** 0 -> "today", 1 -> "tomorrow", 5 -> "in 5 days", -2 -> "2 days ago". */
export function formatDaysUntil(days) {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  return days > 0 ? `in ${days} days` : `${Math.abs(days)} days ago`;
}

export const CYCLE_LABELS = { monthly: '/mo', quarterly: '/qtr', yearly: '/yr' };
