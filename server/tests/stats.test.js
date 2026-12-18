const request = require('supertest');
const app = require('../src/app');
const { getSummary } = require('../src/services/stats.service');
const { registerAndLogin } = require('./helpers');

// "YYYY-MM-DD" for today + n days (UTC), matching how the API stores dates.
function dayOffset(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function add(agent, overrides) {
  const res = await agent.post('/api/subscriptions').send({
    name: 'Item',
    category: 'Other',
    cost: 100,
    billingCycle: 'monthly',
    nextRenewalDate: dayOffset(60),
    ...overrides,
  });
  if (res.status !== 201) throw new Error(JSON.stringify(res.body));
  return res.body.subscription;
}

describe('GET /api/stats/summary', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/stats/summary');
    expect(res.status).toBe(401);
  });

  it('returns zeros for a new user', async () => {
    const { agent } = await registerAndLogin();
    const res = await agent.get('/api/stats/summary');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      monthlyTotal: 0,
      yearlyTotal: 0,
      counts: { active: 0, paused: 0, cancelled: 0, total: 0 },
      byCategory: [],
      upcomingRenewals: [],
      dueThisWeek: 0,
      overdue: [],
    });
  });

  it('normalises costs to monthly and excludes paused and cancelled ones', async () => {
    const { agent } = await registerAndLogin();
    await add(agent, { name: 'AWS', category: 'Cloud', cost: 3000, billingCycle: 'monthly' });
    await add(agent, { name: 'Atlas', category: 'Cloud', cost: 1200, billingCycle: 'quarterly' });
    await add(agent, { name: 'GitHub', category: 'DevTools', cost: 12000, billingCycle: 'yearly' });
    await add(agent, { name: 'Old tool', category: 'SaaS', cost: 999, status: 'cancelled' });
    await add(agent, { name: 'On hold', category: 'SaaS', cost: 500, status: 'paused' });

    const res = await agent.get('/api/stats/summary');

    // 3000 + 1200/3 + 12000/12 = 3000 + 400 + 1000
    expect(res.body.monthlyTotal).toBe(4400);
    expect(res.body.yearlyTotal).toBe(52800);
    expect(res.body.byCategory).toEqual([
      { category: 'Cloud', monthlyTotal: 3400, count: 2 },
      { category: 'DevTools', monthlyTotal: 1000, count: 1 },
    ]);
    expect(res.body.counts).toEqual({ active: 3, paused: 1, cancelled: 1, total: 5 });
  });

  it('lists active renewals in the next 30 days, overdue ones, and counts this week', async () => {
    const { agent } = await registerAndLogin();
    await add(agent, { name: 'Today', nextRenewalDate: dayOffset(0) });
    await add(agent, { name: 'In 5 days', nextRenewalDate: dayOffset(5) });
    await add(agent, { name: 'In 20 days', nextRenewalDate: dayOffset(20) });
    await add(agent, { name: 'In 45 days', nextRenewalDate: dayOffset(45) });
    await add(agent, { name: 'Overdue', nextRenewalDate: dayOffset(-3) });
    await add(agent, { name: 'Cancelled soon', nextRenewalDate: dayOffset(2), status: 'cancelled' });

    const res = await agent.get('/api/stats/summary');

    expect(res.body.upcomingRenewals.map((s) => [s.name, s.daysUntil])).toEqual([
      ['Today', 0],
      ['In 5 days', 5],
      ['In 20 days', 20],
    ]);
    expect(res.body.dueThisWeek).toBe(2);
    expect(res.body.overdue.map((s) => [s.name, s.daysUntil])).toEqual([['Overdue', -3]]);
  });

  it("only counts the current user's data", async () => {
    const alice = await registerAndLogin();
    const bob = await registerAndLogin();
    await add(alice.agent, { cost: 5000 });

    const summary = await getSummary(bob.user.id);
    expect(summary.monthlyTotal).toBe(0);
    expect(summary.counts.total).toBe(0);
  });
});
