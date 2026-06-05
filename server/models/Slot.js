const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
  facultyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Faculty member is required']
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true
  },
  date: {
    type: Date,
    required: [true, 'Date is required']
  },
  startTime: {
    type: String,
    required: [true, 'Start time is required'],
    match: [/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)']
  },
  endTime: {
    type: String,
    required: [true, 'End time is required'],
    match: [/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)']
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  blockReason: {
    type: String,
    maxlength: 200,
    default: null
  },
  maxBookings: {
    type: Number,
    default: 1,
    min: 1,
    max: 10
  },
  currentBookings: {
    type: Number,
    default: 0,
    min: 0
  },
  recurringRule: {
    type: String,
    enum: ['none', 'weekly', 'biweekly'],
    default: 'none'
  }
}, {
  timestamps: true
});

// Indexes
slotSchema.index({ facultyId: 1, date: 1 });
slotSchema.index({ date: 1, isAvailable: 1, isBlocked: 1 });
slotSchema.index({ department: 1, date: 1 });

// Virtual: is slot bookable?
slotSchema.virtual('isBookable').get(function () {
  return this.isAvailable && !this.isBlocked && this.currentBookings < this.maxBookings;
});

module.exports = mongoose.model('Slot', slotSchema);
