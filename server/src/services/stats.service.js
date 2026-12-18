const mongoose = require('mongoose');

const Subscription = require('../models/Subscription');
const { MONTHS_PER_CYCLE } = require('../utils/billing');
const { STATUSES } = require('../constants');

const UPCOMING_WINDOW_DAYS = 30;
const THIS_WEEK_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const round2 = (value) => Math.round(value * 100) / 100;

function startOfUtcDay(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * MongoDB expression: cost divided by the months in its billing cycle.
 * Built from MONTHS_PER_CYCLE so the DB and the JS helper (toMonthly) can't disagree.
 */
const monthlyCostExpression = {
  $divide: [
    '$cost',
    {
      $switch: {
        branches: Object.entries(MONTHS_PER_CYCLE).map(([cycle, months]) => ({
          case: { $eq: ['$billingCycle', cycle] },
          then: months,
        })),
        default: 1,
      },
    },
  ],
};

/**
 * Dashboard numbers for one user. `now` is a parameter so tests can pin "today".
 */
async function getSummary(userId, now = new Date()) {
  // Aggregation pipelines skip Mongoose casting, so the id must be an ObjectId here.
  const user = new mongoose.Types.ObjectId(userId);
  const today = startOfUtcDay(now);
  const windowEnd = new Date(today.getTime() + UPCOMING_WINDOW_DAYS * DAY_MS);

  const [byCategoryRaw, statusCountsRaw, upcoming, overdue] = await Promise.all([
    // Active spend per category, normalised to a monthly amount.
    Subscription.aggregate([
      { $match: { user, status: 'active' } },
      { $addFields: { monthlyCost: monthlyCostExpression } },
      {
        $group: {
          _id: '$category',
          monthlyTotal: { $sum: '$monthlyCost' },
          count: { $sum: 1 },
        },
      },
      { $sort: { monthlyTotal: -1, _id: 1 } },
    ]),
    // How many subscriptions are in each status.
    Subscription.aggregate([{ $match: { user } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    // Active renewals from today up to 30 days ahead (uses the {user, nextRenewalDate} index).
    Subscription.find({
      user,
      status: 'active',
      nextRenewalDate: { $gte: today, $lte: windowEnd },
    }).sort({ nextRenewalDate: 1 }),
    // Active ones whose renewal date has passed without being marked renewed.
    Subscription.find({ user, status: 'active', nextRenewalDate: { $lt: today } }).sort({
      nextRenewalDate: 1,
    }),
  ]);

  const byCategory = byCategoryRaw.map((row) => ({
    category: row._id,
    monthlyTotal: round2(row.monthlyTotal),
    count: row.count,
  }));
  // Round only at the end: 1000/yearly must give yearlyTotal 1000, not round(83.33) * 12 = 999.96.
  const rawMonthlyTotal = byCategoryRaw.reduce((sum, row) => sum + row.monthlyTotal, 0);

  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const row of statusCountsRaw) counts[row._id] = row.count;
  counts.total = statusCountsRaw.reduce((sum, row) => sum + row.count, 0);

  const withDaysUntil = (subscription) => ({
    ...subscription.toJSON(),
    daysUntil: Math.round((subscription.nextRenewalDate.getTime() - today.getTime()) / DAY_MS),
  });
  const upcomingRenewals = upcoming.map(withDaysUntil);

  return {
    monthlyTotal: round2(rawMonthlyTotal),
    yearlyTotal: round2(rawMonthlyTotal * 12),
    counts,
    byCategory,
    upcomingRenewals,
    dueThisWeek: upcomingRenewals.filter((s) => s.daysUntil <= THIS_WEEK_DAYS).length,
    overdue: overdue.map(withDaysUntil),
  };
}

module.exports = { getSummary, UPCOMING_WINDOW_DAYS, THIS_WEEK_DAYS };
