// Drafted by Code0's test-writer agent, reviewed and adopted.
const {
  MONTHS_PER_CYCLE,
  toMonthly,
  addMonthsClamped,
  nextRenewal,
} = require('../src/utils/billing');
const { BILLING_CYCLES } = require('../src/constants');

// UTC midnight for "YYYY-MM-DD", the way the API stores dates.
const utc = (day) => new Date(`${day}T00:00:00.000Z`);
const isoDay = (date) => date.toISOString().slice(0, 10);

describe('MONTHS_PER_CYCLE', () => {
  it('covers exactly the billing cycles the API accepts', () => {
    // stats.service builds a $switch from this map with default 1, so a missing cycle
    // would silently be treated as monthly.
    expect(Object.keys(MONTHS_PER_CYCLE).sort()).toEqual([...BILLING_CYCLES].sort());
  });
});

describe('toMonthly', () => {
  it.each([
    [649, 'monthly', 649],
    [1200, 'quarterly', 400],
    [12000, 'yearly', 1000],
    [0, 'yearly', 0],
  ])('%d billed %s is %d a month', (cost, cycle, expected) => {
    expect(toMonthly(cost, cycle)).toBe(expected);
  });

  it('keeps fractions and leaves rounding to the caller', () => {
    expect(toMonthly(1000, 'yearly')).toBeCloseTo(83.3333, 4);
  });

  it.each(['weekly', 'Monthly', '', undefined, null])('throws for unknown cycle %p', (cycle) => {
    expect(() => toMonthly(100, cycle)).toThrow(`Unknown billing cycle: ${cycle}`);
  });
});

describe('addMonthsClamped', () => {
  it.each([
    ['2027-01-15', 1, '2027-02-15'], // no clamping needed
    ['2027-01-31', 1, '2027-02-28'], // Jan 31 -> Feb 28
    ['2027-01-29', 1, '2027-02-28'],
    ['2028-01-31', 1, '2028-02-29'], // leap year
    ['2028-02-29', 12, '2029-02-28'], // leap day -> non-leap year
    ['2027-03-31', 1, '2027-04-30'], // 31 -> 30-day month
    ['2027-05-31', 1, '2027-06-30'],
    ['2027-12-15', 1, '2028-01-15'], // year rollover
    ['2027-12-31', 2, '2028-02-29'], // rollover + clamp + leap
    ['2026-08-31', 6, '2027-02-28'], // multi-month jump
    ['2027-11-30', 3, '2028-02-29'],
    ['2027-01-31', 24, '2029-01-31'], // whole years, no clamp
    ['2027-06-30', 0, '2027-06-30'], // zero months
  ])('%s + %d month(s) = %s', (start, months, expected) => {
    expect(isoDay(addMonthsClamped(utc(start), months))).toBe(expected);
  });

  it('preserves the UTC time of day', () => {
    const result = addMonthsClamped(new Date('2027-01-31T15:30:45.123Z'), 1);
    expect(result.toISOString()).toBe('2027-02-28T15:30:45.123Z');
  });

  it('accepts an ISO string as input', () => {
    expect(addMonthsClamped('2027-03-31T00:00:00.000Z', 1).toISOString()).toBe(
      '2027-04-30T00:00:00.000Z',
    );
  });

  it('does not mutate the input date and returns a new instance', () => {
    const input = utc('2027-01-31');
    const result = addMonthsClamped(input, 1);

    expect(input.toISOString()).toBe('2027-01-31T00:00:00.000Z');
    expect(result).not.toBe(input);
  });
});

describe('nextRenewal', () => {
  it.each([
    ['monthly', '2027-01-15', '2027-02-15'],
    ['quarterly', '2027-01-15', '2027-04-15'],
    ['yearly', '2027-01-15', '2028-01-15'],
    ['monthly', '2027-01-31', '2027-02-28'],
    ['quarterly', '2027-11-30', '2028-02-29'],
    ['yearly', '2028-02-29', '2029-02-28'],
  ])('%s from %s is %s', (cycle, start, expected) => {
    expect(isoDay(nextRenewal(utc(start), cycle))).toBe(expected);
  });

  it.each(['weekly', '', undefined])('throws for unknown cycle %p', (cycle) => {
    expect(() => nextRenewal(utc('2027-01-15'), cycle)).toThrow(`Unknown billing cycle: ${cycle}`);
  });

  // Regression: object-prototype keys used to be truthy lookups in MONTHS_PER_CYCLE.
  it.each(['toString', 'constructor', '__proto__'])('throws for prototype key %p', (cycle) => {
    expect(() => toMonthly(100, cycle)).toThrow('Unknown billing cycle');
    expect(() => nextRenewal(utc('2027-01-15'), cycle)).toThrow('Unknown billing cycle');
  });
});
