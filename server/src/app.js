const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const apiRoutes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const originCheck = require('./middleware/originCheck');

/**
 * The Express app, without .listen(), so tests can drive it with Supertest
 * and server.js can start it for real.
 */
const app = express();

// Behind a hosting proxy (Render, Railway, ...) so req.secure / req.ip are correct.
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    // Only our own frontend(s) may call the API with cookies.
    origin(origin, callback) {
      const allowed = !origin || env.clientOrigins.includes(origin);
      callback(null, allowed);
    },
    credentials: true,
  }),
);
app.use(originCheck);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
