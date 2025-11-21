const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const { permit } = require('../middleware/roleMiddleware');
const controller = require('../controllers/meetingController');

router.use(authenticate);

router.get('/', permit('SUPER_ADMIN', 'DEAN', 'DATA_ENTRY', 'VIEWER'), controller.list);
router.post('/', permit('DATA_ENTRY'), controller.create);
router.get('/:id', permit('SUPER_ADMIN', 'DEAN', 'DATA_ENTRY', 'VIEWER'), controller.getById);
router.put('/:id', permit('DATA_ENTRY'), controller.update);
router.delete('/:id', permit('DATA_ENTRY'), controller.remove);

module.exports = router;
