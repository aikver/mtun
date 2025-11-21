const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const { permit } = require('../middleware/roleMiddleware');
const admin = require('../controllers/adminController');
const overview = require('../controllers/overviewController');

router.use(authenticate);
router.use(permit('SUPER_ADMIN'));

router.get('/settings', admin.listSettings);
router.post('/settings', admin.setSetting);
router.get('/audit', admin.listAudit);
router.get('/overview', overview.mtunOverview);

module.exports = router;
