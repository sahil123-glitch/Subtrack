// Runs before any module is loaded, so config/env.js validates these values.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-at-least-16-chars';
// Not used to connect: tests connect to an in-memory MongoDB in setupDb.js.
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/unused-in-tests';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
