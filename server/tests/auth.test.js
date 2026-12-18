const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { AUTH_COOKIE } = require('../src/utils/authCookie');

const valid = { name: 'Asha', email: 'Asha@Example.com', password: 'password123' };

describe('POST /api/auth/register', () => {
  it('creates the user, hashes the password and sets an httpOnly cookie', async () => {
    const res = await request(app).post('/api/auth/register').send(valid);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', currency: 'INR' });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.id).toBeDefined();

    const cookie = res.headers['set-cookie'].join(';');
    expect(cookie).toContain(`${AUTH_COOKIE}=`);
    expect(cookie).toContain('HttpOnly');

    const stored = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
    expect(stored.passwordHash).not.toBe(valid.password);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, email: 'asha@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('rejects invalid input with field details', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: '', email: 'nope', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const fields = res.body.error.details.map((d) => d.field).sort();
    expect(fields).toEqual(['email', 'name', 'password']);
  });
});

describe('password length is measured in bytes (bcrypt uses only the first 72)', () => {
  it('rejects a password over 72 UTF-8 bytes even if it is under 72 characters', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, password: 'é'.repeat(40) }); // 40 characters, 80 bytes

    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([{ field: 'password', message: 'Password is too long' }]);
  });

  it('accepts a password of exactly 72 bytes', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, password: 'a'.repeat(72) });

    expect(res.status).toBe(201);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(valid);
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ASHA@example.com', password: valid.password });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('asha@example.com');
    expect(res.headers['set-cookie'].join(';')).toContain(`${AUTH_COOKIE}=`);
  });

  it('rejects a wrong password with 401 and a generic message', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: valid.email, password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  it('gives the same answer for an unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'whatever1' });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });
});

describe('GET /api/auth/me and logout', () => {
  it('returns the current user when the cookie is present', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(valid);

    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('asha@example.com');
  });

  it('returns 401 without a cookie', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 for a tampered token', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', `${AUTH_COOKIE}=not.a.jwt`);
    expect(res.status).toBe(401);
  });

  it('logout clears the cookie so /me is 401 again', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(valid);

    const out = await agent.post('/api/auth/logout');
    expect(out.status).toBe(204);

    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
