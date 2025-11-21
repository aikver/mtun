const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const { permit } = require('../middleware/roleMiddleware');
const controller = require('../controllers/staffController');

router.use(authenticate);

router.get('/', permit('SUPER_ADMIN', 'DEAN', 'DATA_ENTRY'), controller.list);
router.post('/', permit('DATA_ENTRY'), controller.create);
router.put('/:id', permit('DATA_ENTRY'), controller.update);
router.delete('/:id', permit('DATA_ENTRY'), controller.remove);
router.post('/bulk-import', permit('DATA_ENTRY'), controller.bulkImport);

module.exports = router;
