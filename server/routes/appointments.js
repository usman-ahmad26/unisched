const express = require('express');
const router = express.Router();
const {
  getAppointments, getHistory, getQueuePosition,
  bookAppointment, updateAppointment, cancelAppointment,
  checkIn, submitReview
} = require('../controllers/appointmentController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', getAppointments);
router.get('/history', getHistory);
router.get('/queue', getQueuePosition);
router.post('/', authorize('student'), bookAppointment);
router.put('/:id', updateAppointment);
router.delete('/:id', cancelAppointment);
router.post('/:id/checkin', authorize('student'), checkIn);
router.post('/:id/review', submitReview);

module.exports = router;
