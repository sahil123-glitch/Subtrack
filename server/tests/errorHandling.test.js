const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');
const { z } = require('zod');

const app = require('../src/app');
const validate = require('../src/middleware/validate');
const asyncHandler = require('../src/utils/asyncHandler');
const errorHandler = require('../src/middleware/errorHandler');
const ApiError = require('../src/utils/ApiError');

// A tiny app that exercises the middleware in isolation.
function buildTestApp() {
  const testApp = express();
  testApp.use(express.json({ limit: '10kb' }));

  testApp.post(
    '/items/:id',
    validate({
      params: z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id') }),
      body: z.object({ name: z.string().trim().min(1, 'Name is required') }),
    }),
    (req, res) => res.json(req.valid),
  );
  testApp.get(
    '/async-fail',
    asyncHandler(async () => {
      throw ApiError.conflict('Already exists');
    }),
  );
  testApp.get(
    '/cast-fail',
    asyncHandler(async () => {
      await mongoose.model('Probe', new mongoose.Schema({})).findById('not-an-id');
    }),
  );
  testApp.get('/boom', () => {
    throw new Error('unexpected');
  });

  testApp.use(errorHandler);
  return testApp;
}

const testApp = buildTestApp();
const validId = '64b7f9f0c2a4b2a1d0e1f2a3';

describe('validate middleware', () => {
  it('passes parsed values on req.valid', async () => {
    const res = await request(testApp)
      .post(`/items/${validId}`)
      .send({ name: '  Netflix  ', extra: 'stripped' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ params: { id: validId }, body: { name: 'Netflix' } });
  });

  it('returns 400 VALIDATION_ERROR with field details', async () => {
    const res = await request(testApp).post('/items/123').send({ name: '' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([{ field: 'id', message: 'Invalid id' }]);
  });
});

describe('errorHandler', () => {
  it('forwards async ApiErrors with their status', async () => {
    const res = await request(testApp).get('/async-fail');
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: { code: 'CONFLICT', message: 'Already exists' } });
  });

  it('maps Mongoose CastError to 400 INVALID_ID', async () => {
    const res = await request(testApp).get('/cast-fail');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ID');
  });

  it('turns unexpected errors into 500 without exposing the message', async () => {
    const res = await request(testApp).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(res.body.error.message).toBe('Something went wrong');
  });

  it('answers malformed JSON with 400 INVALID_JSON', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects bodies over 10kb with 413', async () => {
    const res = await request(app)
      .post('/api/health')
      .send({ big: 'x'.repeat(11 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
