const mongoose = require('mongoose');
const { CURRENCIES } = require('../constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Never returned by queries unless explicitly asked for with .select('+passwordHash').
    passwordHash: { type: String, required: true, select: false },
    currency: { type: String, enum: CURRENCIES, default: 'INR' },
  },
  {
    timestamps: true,
    toJSON: {
      // Shape sent to the client: `id` instead of `_id`, no internals, never the hash.
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

module.exports = mongoose.model('User', userSchema);
