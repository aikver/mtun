const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const { permit } = require('../middleware/roleMiddleware');
const controller = require('../controllers/usersController');

router.use(authenticate);

router.get('/', permit('SUPER_ADMIN'), controller.list);
router.post('/', permit('SUPER_ADMIN'), controller.create);
router.put('/:id', permit('SUPER_ADMIN'), controller.update);
router.delete('/:id', permit('SUPER_ADMIN'), controller.remove);
router.post('/invite', permit('SUPER_ADMIN'), controller.invite);
router.post('/bulk-import', permit('SUPER_ADMIN'), controller.bulkImport);
router.get('/invite-token', permit('SUPER_ADMIN'), controller.getInviteToken);

module.exports = router;
