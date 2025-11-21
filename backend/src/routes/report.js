const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const report = require('../controllers/reportController');

router.use(authenticate);

router.get('/summary', report.summary);
router.get('/meetings-by-month', report.meetingsByMonth);
router.get('/issues-by-university', report.issuesByUniversity);
router.get('/users-by-role', report.usersByRole);
router.get('/dean-overview', report.deanOverview);
router.get('/tenant-home', report.tenantHome);
router.get('/mtun-overview', report.mtunOverviewPublic);
router.get('/export', report.exportData);

module.exports = router;
