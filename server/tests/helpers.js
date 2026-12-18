const request = require('supertest');
const app = require('../src/app');

let counter = 0;

/** Registers a fresh user and returns a Supertest agent that keeps its auth cookie. */
async function registerAndLogin(overrides = {}) {
  counter += 1;
  const credentials = {
    name: `Test User ${counter}`,
    email: `user${counter}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send(credentials);
  if (res.status !== 201) {
    throw new Error(`Test registration failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { agent, user: res.body.user, credentials };
}

module.exports = { registerAndLogin };
