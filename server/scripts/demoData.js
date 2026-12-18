const User = require('../src/models/User');
const Subscription = require('../src/models/Subscription');
const authService = require('../src/services/auth.service');

const DEMO_USER = {
  name: 'Demo User',
  email: 'demo@subtrack.dev',
  password: 'Demo@1234',
  currency: 'INR',
};

// [name, provider, category, cost, billingCycle, renews in N days, status, owner]
const DEMO_SUBSCRIPTIONS = [
  ['AWS', 'Amazon Web Services', 'Cloud', 4200, 'monthly', 3, 'active', 'Backend team'],
  ['MongoDB Atlas', 'MongoDB', 'Cloud', 2400, 'quarterly', 12, 'active', 'Backend team'],
  ['Vercel Pro', 'Vercel', 'Cloud', 1700, 'monthly', 6, 'active', 'Frontend team'],
  ['DigitalOcean Droplet', 'DigitalOcean', 'Cloud', 500, 'monthly', -2, 'active', 'Me'],
  ['GitHub Copilot', 'GitHub', 'DevTools', 10000, 'yearly', 25, 'active', 'Me'],
  ['JetBrains All Products', 'JetBrains', 'DevTools', 24900, 'yearly', 140, 'paused', 'Me'],
  ['Notion Plus', 'Notion', 'SaaS', 850, 'monthly', 18, 'active', 'Team'],
  ['Figma Professional', 'Figma', 'SaaS', 1250, 'monthly', 40, 'active', 'Design'],
  ['Slack Pro', 'Slack', 'SaaS', 730, 'monthly', 9, 'cancelled', 'Team'],
  ['Netflix', 'Netflix', 'Entertainment', 649, 'monthly', 1, 'active', 'Personal'],
  ['Spotify Premium', 'Spotify', 'Entertainment', 119, 'monthly', 22, 'active', 'Personal'],
  ['Domain: subtrack.dev', 'Namecheap', 'Utilities', 1500, 'yearly', 200, 'active', 'Me'],
];

function daysFromToday(days, now) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
}

/**
 * Replaces the demo user's data with a fresh, realistic set.
 * Renewal dates are relative to `now`, so the dashboard always has something "due soon".
 * Only the demo account is touched; other users' data is left alone.
 */
async function seedDemoData(now = new Date()) {
  const existing = await User.findOne({ email: DEMO_USER.email });
  if (existing) {
    await Subscription.deleteMany({ user: existing._id });
    await User.deleteOne({ _id: existing._id });
  }

  const user = await authService.register(DEMO_USER);

  const docs = DEMO_SUBSCRIPTIONS.map(
    ([name, provider, category, cost, billingCycle, days, status, owner]) => ({
      user: user._id,
      name,
      provider,
      category,
      cost,
      billingCycle,
      nextRenewalDate: daysFromToday(days, now),
      status,
      owner,
    }),
  );
  await Subscription.insertMany(docs);

  return { user, count: docs.length };
}

module.exports = { seedDemoData, DEMO_USER, DEMO_SUBSCRIPTIONS };
