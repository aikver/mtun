const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const { permit } = require('../middleware/roleMiddleware');
const ctrl = require('../controllers/facilityController');

router.use(authenticate);

router.get('/', permit('SUPER_ADMIN', 'DEAN', 'DATA_ENTRY'), ctrl.list);
router.post('/', permit('DATA_ENTRY'), ctrl.create);
router.put('/:id', permit('DATA_ENTRY'), ctrl.update);
router.delete('/:id', permit('DATA_ENTRY'), ctrl.remove);

module.exports = router;
