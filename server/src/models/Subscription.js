const mongoose = require('mongoose');
const { CATEGORIES, BILLING_CYCLES, STATUSES } = require('../constants');

const subscriptionSchema = new mongoose.Schema(
  {
    // Owner of the record. Every query filters on this, so users only see their own data.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    provider: { type: String, trim: true, maxlength: 100, default: '' },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    cost: { type: Number, required: true, min: 0 },
    billingCycle: { type: String, enum: BILLING_CYCLES, required: true },
    nextRenewalDate: { type: Date, required: true },
    status: { type: String, enum: STATUSES, default: 'active' },
    // Who is responsible for it, e.g. a team member's name.
    owner: { type: String, trim: true, maxlength: 80, default: '' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    url: { type: String, trim: true, maxlength: 300, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.user = ret.user.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Serves "my subscriptions" and "my renewals in the next N days".
// It starts with `user`, so it also covers queries that filter on user alone.
subscriptionSchema.index({ user: 1, nextRenewalDate: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
