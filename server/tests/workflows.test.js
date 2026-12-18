/**
 * End-to-end walk through the six user workflows from the plan, in order,
 * through the real HTTP API and a real (in-memory) MongoDB.
 */
const request = require('supertest');
const app = require('../src/app');

function dayOffset(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

describe('user workflows, end to end', () => {
  it('onboard → track → review → renew → clean up → log out', async () => {
    const agent = request.agent(app);

    // 1. Onboard: register, auto-logged-in, empty dashboard.
    const registered = await agent
      .post('/api/auth/register')
      .send({ name: 'Asha Rao', email: 'asha@example.com', password: 'password123', currency: 'INR' });
    expect(registered.status).toBe(201);
    expect((await agent.get('/api/auth/me')).body.user.name).toBe('Asha Rao');

    let summary = (await agent.get('/api/stats/summary')).body;
    expect(summary.counts.total).toBe(0);
    expect(summary.monthlyTotal).toBe(0);

    // 2. Track: add subscriptions; an invalid one is rejected and nothing is stored.
    const invalid = await agent.post('/api/subscriptions').send({ name: 'Broken', cost: -1 });
    expect(invalid.status).toBe(400);

    const add = async (body) => {
      const res = await agent.post('/api/subscriptions').send(body);
      expect(res.status).toBe(201);
      return res.body.subscription;
    };
    const aws = await add({
      name: 'AWS',
      category: 'Cloud',
      cost: 3000,
      billingCycle: 'monthly',
      nextRenewalDate: dayOffset(2),
    });
    await add({
      name: 'GitHub Copilot',
      category: 'DevTools',
      cost: 12000,
      billingCycle: 'yearly',
      nextRenewalDate: dayOffset(20),
    });
    const figma = await add({
      name: 'Figma',
      category: 'SaaS',
      cost: 1200,
      billingCycle: 'monthly',
      nextRenewalDate: dayOffset(45),
    });

    // 3. Review: dashboard reflects the new data.
    summary = (await agent.get('/api/stats/summary')).body;
    expect(summary.monthlyTotal).toBe(3000 + 1000 + 1200);
    expect(summary.dueThisWeek).toBe(1);
    expect(summary.upcomingRenewals.map((s) => s.name)).toEqual(['AWS', 'GitHub Copilot']);

    // 4. Renew: AWS is paid, its date moves forward a month and it leaves "this week".
    const renewed = await agent.post(`/api/subscriptions/${aws.id}/renew`);
    expect(renewed.status).toBe(200);
    expect(new Date(renewed.body.subscription.nextRenewalDate).getTime()).toBeGreaterThan(
      new Date(aws.nextRenewalDate).getTime(),
    );
    expect((await agent.get('/api/stats/summary')).body.dueThisWeek).toBe(0);

    // 5. Clean up: find the SaaS spend, cancel it, the monthly total drops; delete it.
    const saas = await agent.get('/api/subscriptions?category=SaaS&sort=-cost');
    expect(saas.body.data.map((s) => s.name)).toEqual(['Figma']);

    await agent.patch(`/api/subscriptions/${figma.id}`).send({ status: 'cancelled' });
    summary = (await agent.get('/api/stats/summary')).body;
    expect(summary.monthlyTotal).toBe(4000);
    expect(summary.counts).toMatchObject({ active: 2, cancelled: 1 });

    expect((await agent.delete(`/api/subscriptions/${figma.id}`)).status).toBe(204);
    expect((await agent.get('/api/subscriptions')).body.total).toBe(2);

    // 6. Session: log out, protected endpoints now refuse; logging back in restores access.
    expect((await agent.post('/api/auth/logout')).status).toBe(204);
    expect((await agent.get('/api/subscriptions')).status).toBe(401);
    expect((await agent.get('/api/stats/summary')).status).toBe(401);

    await agent.post('/api/auth/login').send({ email: 'asha@example.com', password: 'password123' });
    expect((await agent.get('/api/subscriptions')).body.total).toBe(2);
  });
});
