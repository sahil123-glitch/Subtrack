const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Subscription = require('../src/models/Subscription');
const { seedDemoData, DEMO_USER, DEMO_SUBSCRIPTIONS } = require('../scripts/demoData');
const { registerAndLogin } = require('./helpers');

describe('seedDemoData', () => {
  it('creates a demo user who can log in and see their data', async () => {
    const { count } = await seedDemoData();
    expect(count).toBe(DEMO_SUBSCRIPTIONS.length);

    const agent = request.agent(app);
    const login = await agent
      .post('/api/auth/login')
      .send({ email: DEMO_USER.email, password: DEMO_USER.password });
    expect(login.status).toBe(200);

    const list = await agent.get('/api/subscriptions?limit=100');
    expect(list.body.total).toBe(DEMO_SUBSCRIPTIONS.length);

    const summary = await agent.get('/api/stats/summary');
    expect(summary.body.monthlyTotal).toBeGreaterThan(0);
    expect(summary.body.upcomingRenewals.length).toBeGreaterThan(0);
    expect(summary.body.overdue.length).toBeGreaterThan(0);
  });

  it('can be re-run without duplicating data, and leaves other users alone', async () => {
    const other = await registerAndLogin();
    await other.agent.post('/api/subscriptions').send({
      name: 'Mine',
      cost: 10,
      billingCycle: 'monthly',
      nextRenewalDate: '2027-01-01',
    });

    await seedDemoData();
    await seedDemoData();

    expect(await User.countDocuments({ email: DEMO_USER.email })).toBe(1);
    expect(await Subscription.countDocuments()).toBe(DEMO_SUBSCRIPTIONS.length + 1);
  });
});
