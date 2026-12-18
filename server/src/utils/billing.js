// Billing-cycle math. Pure functions, no DB, so they are easy to unit-test.

const MONTHS_PER_CYCLE = { monthly: 1, quarterly: 3, yearly: 12 };

function monthsIn(cycle) {
  // hasOwn, not a plain lookup: MONTHS_PER_CYCLE['toString'] would otherwise be "found".
  if (!Object.hasOwn(MONTHS_PER_CYCLE, cycle)) {
    throw new Error(`Unknown billing cycle: ${cycle}`);
  }
  return MONTHS_PER_CYCLE[cycle];
}

/** What a subscription costs per month, e.g. 1200/yearly -> 100. */
function toMonthly(cost, cycle) {
  return cost / monthsIn(cycle);
}

/**
 * Adds whole months in UTC, clamping to the last day of the target month.
 * Plain setMonth() overflows: Jan 31 + 1 month would become Mar 3 (or Mar 2).
 * Here Jan 31 + 1 month = Feb 28 (Feb 29 in a leap year).
 */
function addMonthsClamped(date, months) {
  const source = new Date(date);
  const day = source.getUTCDate();

  const result = new Date(source);
  result.setUTCDate(1); // avoid overflow while changing the month
  result.setUTCMonth(result.getUTCMonth() + months);

  const lastDayOfTargetMonth = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, lastDayOfTargetMonth));
  return result;
}

/** The renewal date one billing cycle after `date`. */
function nextRenewal(date, cycle) {
  return addMonthsClamped(date, monthsIn(cycle));
}

module.exports = { MONTHS_PER_CYCLE, toMonthly, addMonthsClamped, nextRenewal };
