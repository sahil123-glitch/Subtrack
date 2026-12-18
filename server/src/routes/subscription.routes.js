const { Router } = require('express');

const requireAuth = require('../middleware/auth');
const validate = require('../middleware/validate');
const controller = require('../controllers/subscription.controller');
const {
  createSubscriptionSchema,
  updateSubscriptionSchema,
  idParamSchema,
  listSubscriptionsSchema,
} = require('../validators/subscription.schema');

const router = Router();

// Every subscription route requires a logged-in user.
router.use(requireAuth);

router.get('/', validate(listSubscriptionsSchema), controller.list);
router.post('/', validate(createSubscriptionSchema), controller.create);
router.get('/:id', validate(idParamSchema), controller.getOne);
router.patch('/:id', validate(updateSubscriptionSchema), controller.update);
router.delete('/:id', validate(idParamSchema), controller.remove);
router.post('/:id/renew', validate(idParamSchema), controller.renew);

module.exports = router;
