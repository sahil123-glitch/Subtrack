const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const request = require('supertest');

const serveClient = require('../src/middleware/serveClient');
const notFound = require('../src/middleware/notFound');
const errorHandler = require('../src/middleware/errorHandler');

describe('serveClient', () => {
  let distDir;
  let app;

  beforeAll(() => {
    distDir = fs.mkdtempSync(path.join(os.tmpdir(), 'subtrack-dist-'));
    fs.writeFileSync(path.join(distDir, 'index.html'), '<div id="root"></div>');
    fs.writeFileSync(path.join(distDir, 'app.js'), 'console.log("app")');

    app = express();
    app.use(serveClient(distDir));
    app.use(notFound);
    app.use(errorHandler);
  });

  afterAll(() => fs.rmSync(distDir, { recursive: true, force: true }));

  it('serves built files', async () => {
    const res = await request(app).get('/app.js');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/javascript/);
  });

  it.each(['/', '/subscriptions', '/subscriptions/123/edit'])(
    'serves the React app for %s, so refreshing a page works',
    async (url) => {
      const res = await request(app).get(url);
      expect(res.status).toBe(200);
      expect(res.text).toContain('id="root"');
    },
  );

  it('still returns a JSON 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });
});
