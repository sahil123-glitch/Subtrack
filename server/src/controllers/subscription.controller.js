const subscriptionService = require('../services/subscription.service');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const result = await subscriptionService.list(req.user.id, req.valid.query);
  res.json(result);
});

const getOne = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.getById(req.user.id, req.valid.params.id);
  res.json({ subscription });
});

const create = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.create(req.user.id, req.valid.body);
  res.status(201).json({ subscription });
});

const update = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.update(
    req.user.id,
    req.valid.params.id,
    req.valid.body,
  );
  res.json({ subscription });
});

const remove = asyncHandler(async (req, res) => {
  await subscriptionService.remove(req.user.id, req.valid.params.id);
  res.status(204).end();
});

const renew = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.renew(req.user.id, req.valid.params.id);
  res.json({ subscription });
});

module.exports = { list, getOne, create, update, remove, renew };
