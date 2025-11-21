const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const { permit } = require('../middleware/roleMiddleware');
const controller = require('../controllers/universityController');

router.use(authenticate);

router.get('/', controller.list);
router.post('/', permit('SUPER_ADMIN'), controller.create);
router.get('/:id', controller.getById);
router.put('/:id', permit('SUPER_ADMIN'), controller.update);
router.delete('/:id', permit('SUPER_ADMIN'), controller.remove);

module.exports = router;

