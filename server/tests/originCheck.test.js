const request = require('supertest');
const app = require('../src/app');
const Subscription = require('../src/models/Subscription');
const { registerAndLogin } = require('./helpers');

// CLIENT_ORIGIN is http://localhost:5173 in tests/setupEnv.js.
const OWN_ORIGIN = 'http://localhost:5173';
const EVIL_ORIGIN = 'https://evil.example';

describe('cross-site request protection', () => {
  async function withSubscription() {
    const { agent } = await registerAndLogin();
    const { body } = await agent.post('/api/subscriptions').send({
      name: 'AWS',
      cost: 100,
      billingCycle: 'monthly',
      nextRenewalDate: '2027-01-15',
    });
    return { agent, id: body.subscription.id };
  }

  it('blocks a state-changing request from another site, even with a valid session cookie', async () => {
    const { agent, id } = await withSubscription();

    const res = await agent.post(`/api/subscriptions/${id}/renew`).set('Origin', EVIL_ORIGIN);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN_ORIGIN');
    const stored = await Subscription.findById(id);
    expect(stored.nextRenewalDate.toISOString()).toBe('2027-01-15T00:00:00.000Z');
  });

  it('blocks cross-site deletes', async () => {
    const { agent, id } = await withSubscription();

    const res = await agent.delete(`/api/subscriptions/${id}`).set('Origin', EVIL_ORIGIN);

    expect(res.status).toBe(403);
    expect(await Subscription.findById(id)).not.toBeNull();
  });

  it('allows the same request from our own frontend', async () => {
    const { agent, id } = await withSubscription();

    const res = await agent.post(`/api/subscriptions/${id}/renew`).set('Origin', OWN_ORIGIN);

    expect(res.status).toBe(200);
  });

  it('allows reads from anywhere (CORS still hides the response from other sites)', async () => {
    const res = await request(app).get('/api/health').set('Origin', EVIL_ORIGIN);
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
