const statsService = require('../services/stats.service');
const asyncHandler = require('../utils/asyncHandler');

const summary = asyncHandler(async (req, res) => {
  const result = await statsService.getSummary(req.user.id);
  res.json(result);
});

module.exports = { summary };
