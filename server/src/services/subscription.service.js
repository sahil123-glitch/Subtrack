const Subscription = require('../models/Subscription');
const ApiError = require('../utils/ApiError');
const { nextRenewal } = require('../utils/billing');
const { SORT_OPTIONS } = require('../constants');

// Every query below includes `user: userId`. Someone else's record is
// indistinguishable from a missing one (404), so ids can't be probed.

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function list(userId, { q, status, category, sort, page, limit }) {
  const filter = { user: userId };
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (q) {
    // Escaped, so user input is matched literally and can't inject regex patterns.
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: pattern }, { provider: pattern }, { owner: pattern }];
  }

  const [data, total] = await Promise.all([
    Subscription.find(filter)
      .sort(SORT_OPTIONS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Subscription.countDocuments(filter),
  ]);

  return { data, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

async function getById(userId, id) {
  const subscription = await Subscription.findOne({ _id: id, user: userId });
  if (!subscription) throw ApiError.notFound('Subscription not found');
  return subscription;
}

function create(userId, data) {
  return Subscription.create({ ...data, user: userId });
}

async function update(userId, id, changes) {
  const subscription = await Subscription.findOneAndUpdate(
    { _id: id, user: userId },
    { $set: changes },
    { new: true, runValidators: true },
  );
  if (!subscription) throw ApiError.notFound('Subscription not found');
  return subscription;
}

async function remove(userId, id) {
  const { deletedCount } = await Subscription.deleteOne({ _id: id, user: userId });
  if (deletedCount === 0) throw ApiError.notFound('Subscription not found');
}

/** "I paid this renewal": move the renewal date forward by one billing cycle. */
async function renew(userId, id) {
  const subscription = await getById(userId, id);
  if (subscription.status === 'cancelled') {
    throw ApiError.conflict('A cancelled subscription cannot be renewed');
  }
  subscription.nextRenewalDate = nextRenewal(
    subscription.nextRenewalDate,
    subscription.billingCycle,
  );
  await subscription.save();
  return subscription;
}

module.exports = { list, getById, create, update, remove, renew };
