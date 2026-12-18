const request = require('supertest');
const app = require('../src/app');
const Subscription = require('../src/models/Subscription');
const { registerAndLogin } = require('./helpers');

const netflix = {
  name: 'Netflix',
  provider: 'Netflix Inc.',
  category: 'Entertainment',
  cost: 649,
  billingCycle: 'monthly',
  nextRenewalDate: '2027-01-15',
};

describe('subscriptions API', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/subscriptions');
    expect(res.status).toBe(401);
  });

  it('creates a subscription and stores it for the current user', async () => {
    const { agent, user } = await registerAndLogin();

    const res = await agent.post('/api/subscriptions').send({ ...netflix, user: 'someone-else' });

    expect(res.status).toBe(201);
    expect(res.body.subscription).toMatchObject({
      name: 'Netflix',
      cost: 649,
      status: 'active',
      user: user.id,
      nextRenewalDate: '2027-01-15T00:00:00.000Z',
    });
    const stored = await Subscription.findById(res.body.subscription.id);
    expect(stored.user.toString()).toBe(user.id);
  });

  it('rejects invalid data with field details', async () => {
    const { agent } = await registerAndLogin();

    const res = await agent
      .post('/api/subscriptions')
      .send({ name: '', cost: -5, billingCycle: 'weekly', nextRenewalDate: '15/01/2027' });

    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field).sort();
    expect(fields).toEqual(['billingCycle', 'cost', 'name', 'nextRenewalDate']);
    expect(await Subscription.countDocuments()).toBe(0);
  });

  it('lists with filter, search, sort and pagination', async () => {
    const { agent } = await registerAndLogin();
    await agent.post('/api/subscriptions').send(netflix);
    await agent.post('/api/subscriptions').send({
      ...netflix,
      name: 'AWS',
      category: 'Cloud',
      cost: 3000,
      nextRenewalDate: '2027-01-01',
    });
    await agent.post('/api/subscriptions').send({
      ...netflix,
      name: 'Vercel Pro',
      category: 'Cloud',
      cost: 1700,
      status: 'cancelled',
    });

    const all = await agent.get('/api/subscriptions?sort=-cost');
    expect(all.body.total).toBe(3);
    expect(all.body.data.map((s) => s.name)).toEqual(['AWS', 'Vercel Pro', 'Netflix']);

    const cloudActive = await agent.get('/api/subscriptions?category=Cloud&status=active');
    expect(cloudActive.body.data.map((s) => s.name)).toEqual(['AWS']);

    const search = await agent.get('/api/subscriptions?q=vercel');
    expect(search.body.data.map((s) => s.name)).toEqual(['Vercel Pro']);

    const page2 = await agent.get('/api/subscriptions?sort=renewal&limit=2&page=2');
    expect(page2.body).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
    expect(page2.body.data).toHaveLength(1);

    const badQuery = await agent.get('/api/subscriptions?sort=hacker');
    expect(badQuery.status).toBe(400);
  });

  it('treats regex characters in search literally', async () => {
    const { agent } = await registerAndLogin();
    await agent.post('/api/subscriptions').send(netflix);

    const res = await agent.get('/api/subscriptions?q=.*');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
  });

  it('gets, updates and deletes a subscription', async () => {
    const { agent } = await registerAndLogin();
    const { body } = await agent.post('/api/subscriptions').send(netflix);
    const id = body.subscription.id;

    const got = await agent.get(`/api/subscriptions/${id}`);
    expect(got.status).toBe(200);
    expect(got.body.subscription.name).toBe('Netflix');

    const patched = await agent.patch(`/api/subscriptions/${id}`).send({ cost: 499, status: 'paused' });
    expect(patched.status).toBe(200);
    expect(patched.body.subscription).toMatchObject({ cost: 499, status: 'paused', name: 'Netflix' });

    const emptyPatch = await agent.patch(`/api/subscriptions/${id}`).send({});
    expect(emptyPatch.status).toBe(400);

    const deleted = await agent.delete(`/api/subscriptions/${id}`);
    expect(deleted.status).toBe(204);
    expect(await Subscription.findById(id)).toBeNull();

    const again = await agent.get(`/api/subscriptions/${id}`);
    expect(again.status).toBe(404);
  });

  it('returns 400 for a malformed id', async () => {
    const { agent } = await registerAndLogin();
    const res = await agent.get('/api/subscriptions/not-an-id');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it("does not let one user read, change or delete another user's subscription", async () => {
    const alice = await registerAndLogin();
    const bob = await registerAndLogin();
    const { body } = await alice.agent.post('/api/subscriptions').send(netflix);
    const id = body.subscription.id;

    expect((await bob.agent.get(`/api/subscriptions/${id}`)).status).toBe(404);
    expect((await bob.agent.patch(`/api/subscriptions/${id}`).send({ cost: 1 })).status).toBe(404);
    expect((await bob.agent.post(`/api/subscriptions/${id}/renew`)).status).toBe(404);
    expect((await bob.agent.delete(`/api/subscriptions/${id}`)).status).toBe(404);
    expect((await bob.agent.get('/api/subscriptions')).body.total).toBe(0);

    const untouched = await Subscription.findById(id);
    expect(untouched.cost).toBe(649);
  });
});

describe('POST /api/subscriptions/:id/renew', () => {
  async function createWith(agent, overrides) {
    const { body } = await agent.post('/api/subscriptions').send({ ...netflix, ...overrides });
    return body.subscription.id;
  }

  it.each([
    ['monthly', '2027-01-15', '2027-02-15T00:00:00.000Z'],
    ['quarterly', '2027-01-15', '2027-04-15T00:00:00.000Z'],
    ['yearly', '2027-01-15', '2028-01-15T00:00:00.000Z'],
    ['monthly', '2027-01-31', '2027-02-28T00:00:00.000Z'],
    ['monthly', '2028-01-31', '2028-02-29T00:00:00.000Z'],
  ])('%s from %s moves to %s', async (billingCycle, nextRenewalDate, expected) => {
    const { agent } = await registerAndLogin();
    const id = await createWith(agent, { billingCycle, nextRenewalDate });

    const res = await agent.post(`/api/subscriptions/${id}/renew`);

    expect(res.status).toBe(200);
    expect(res.body.subscription.nextRenewalDate).toBe(expected);
    const stored = await Subscription.findById(id);
    expect(stored.nextRenewalDate.toISOString()).toBe(expected);
  });

  it('refuses to renew a cancelled subscription', async () => {
    const { agent } = await registerAndLogin();
    const id = await createWith(agent, { status: 'cancelled' });

    const res = await agent.post(`/api/subscriptions/${id}/renew`);
    expect(res.status).toBe(409);
  });
});

describe('subscription validation and edge cases', () => {
  async function create(agent, overrides = {}) {
    const res = await agent.post('/api/subscriptions').send({ ...netflix, ...overrides });
    return res.body.subscription.id;
  }

  it('fills defaults for a minimal subscription', async () => {
    const { agent } = await registerAndLogin();
    const res = await agent.post('/api/subscriptions').send({
      name: 'Minimal',
      cost: 0,
      billingCycle: 'yearly',
      nextRenewalDate: '2027-06-01',
    });

    expect(res.status).toBe(201);
    expect(res.body.subscription).toMatchObject({
      category: 'Other',
      status: 'active',
      provider: '',
      owner: '',
      notes: '',
      url: '',
    });
  });

  it.each(['javascript:alert(document.domain)', 'ftp://files.example.com', 'not a url'])(
    'rejects the url %p (only http/https links are stored)',
    async (url) => {
      const { agent } = await registerAndLogin();

      const res = await agent.post('/api/subscriptions').send({ ...netflix, url });

      expect(res.status).toBe(400);
      expect(res.body.error.details).toEqual([
        { field: 'url', message: 'Enter a valid http(s) URL' },
      ]);
      expect(await Subscription.countDocuments()).toBe(0);
    },
  );

  it('accepts an https url and lets PATCH clear it with ""', async () => {
    const { agent } = await registerAndLogin();
    const id = await create(agent, { url: 'https://netflix.com/account' });

    const cleared = await agent.patch(`/api/subscriptions/${id}`).send({ url: '' });

    expect(cleared.status).toBe(200);
    expect(cleared.body.subscription.url).toBe('');
  });

  it('validates PATCH bodies and leaves the record unchanged on error', async () => {
    const { agent } = await registerAndLogin();
    const id = await create(agent);

    const res = await agent
      .patch(`/api/subscriptions/${id}`)
      .send({ cost: -1, status: 'deleted', url: 'javascript:alert(1)' });

    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field).sort();
    expect(fields).toEqual(['cost', 'status', 'url']);

    const stored = await Subscription.findById(id);
    expect(stored.cost).toBe(649);
    expect(stored.status).toBe('active');
  });

  it('does not let PATCH move a subscription to another user', async () => {
    const alice = await registerAndLogin();
    const bob = await registerAndLogin();
    const id = await create(alice.agent);

    const res = await alice.agent.patch(`/api/subscriptions/${id}`).send({ user: bob.user.id });

    // `user` is stripped, which leaves an empty update.
    expect(res.status).toBe(400);
    const stored = await Subscription.findById(id);
    expect(stored.user.toString()).toBe(alice.user.id);
  });

  it('stores a PATCHed date at UTC midnight', async () => {
    const { agent } = await registerAndLogin();
    const id = await create(agent);

    const res = await agent.patch(`/api/subscriptions/${id}`).send({ nextRenewalDate: '2027-03-31' });

    expect(res.body.subscription.nextRenewalDate).toBe('2027-03-31T00:00:00.000Z');
  });

  it('returns 404 for a well-formed id that does not exist', async () => {
    const { agent } = await registerAndLogin();
    const missing = '64b7f9f0c2a4b2a1d0e1f2a3';

    expect((await agent.get(`/api/subscriptions/${missing}`)).status).toBe(404);
    expect((await agent.patch(`/api/subscriptions/${missing}`).send({ cost: 1 })).status).toBe(404);
    expect((await agent.post(`/api/subscriptions/${missing}/renew`)).status).toBe(404);
    expect((await agent.delete(`/api/subscriptions/${missing}`)).status).toBe(404);
  });

  it('returns 404 when deleting the same subscription twice', async () => {
    const { agent } = await registerAndLogin();
    const id = await create(agent);

    expect((await agent.delete(`/api/subscriptions/${id}`)).status).toBe(204);
    expect((await agent.delete(`/api/subscriptions/${id}`)).status).toBe(404);
  });

  it('searches provider and owner as well as name', async () => {
    const { agent } = await registerAndLogin();
    await create(agent, { name: 'Compute', provider: 'Amazon Web Services', owner: 'Ops' });
    await create(agent, { name: 'Design tool', provider: 'Figma', owner: 'Priya' });

    const byProvider = await agent.get('/api/subscriptions?q=amazon');
    expect(byProvider.body.data.map((s) => s.name)).toEqual(['Compute']);

    const byOwner = await agent.get('/api/subscriptions?q=priya');
    expect(byOwner.body.data.map((s) => s.name)).toEqual(['Design tool']);
  });

  it('returns an empty page past the end and validates limit bounds', async () => {
    const { agent } = await registerAndLogin();
    await create(agent);

    const pastEnd = await agent.get('/api/subscriptions?page=5');
    expect(pastEnd.status).toBe(200);
    expect(pastEnd.body).toMatchObject({ data: [], total: 1, page: 5, totalPages: 1 });

    expect((await agent.get('/api/subscriptions?limit=0')).status).toBe(400);
    expect((await agent.get('/api/subscriptions?limit=101')).status).toBe(400);
    expect((await agent.get('/api/subscriptions?page=0')).status).toBe(400);
  });
});
