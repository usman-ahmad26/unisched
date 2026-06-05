// server/routes/slots.js
const express = require('express');
const router = express.Router();
const { createSlots, getSlots, updateSlot, blockSlot, deleteSlot } = require('../controllers/slotController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.post('/', authorize('faculty', 'admin'), createSlots);
router.get('/', getSlots);
router.put('/:id', authorize('faculty', 'admin'), updateSlot);
router.put('/block/:id', authorize('faculty', 'admin'), blockSlot);
router.delete('/:id', authorize('faculty', 'admin'), deleteSlot);

module.exports = router;
