const path = require('path');
const express = require('express');

/**
 * Serves the built React app, so the site and the API share one origin. That keeps the auth
 * cookie first-party: Safari and private windows block cookies from a separate API domain.
 * Paths without a matching file get index.html, because React Router handles them in the
 * browser. Unknown /api routes are skipped so they still return a JSON 404.
 */
function serveClient(distDir) {
  const router = express.Router();

  router.use(express.static(distDir));
  router.get(/^\/(?!api(\/|$))/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });

  return router;
}

module.exports = serveClient;
