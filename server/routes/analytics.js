const express = require('express');
const router = express.Router();
const { getPeakHours, getNoShowRates, getUtilization, getOverview, getAuditLogs } = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/overview', getOverview);
router.get('/peak-hours', authorize('faculty', 'staff', 'admin'), getPeakHours);
router.get('/no-show-rates', authorize('faculty', 'staff', 'admin'), getNoShowRates);
router.get('/utilization', authorize('faculty', 'staff', 'admin'), getUtilization);
router.get('/audit-logs', authorize('admin', 'staff'), getAuditLogs);

module.exports = router;
