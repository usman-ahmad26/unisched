const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorRole: { type: String, enum: ['student', 'faculty'], required: true },
  rating: { type: Number, min: 1, max: 5 },
  comment: { type: String, maxlength: 500 },
  createdAt: { type: Date, default: Date.now }
});

const appointmentSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Student is required']
  },
  facultyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Faculty member is required']
  },
  slotId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Slot',
    required: [true, 'Slot is required']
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
    required: [true, 'Start time is required']
  },
  endTime: {
    type: String,
    required: [true, 'End time is required']
  },
  reason: {
    type: String,
    required: [true, 'Reason is required'],
    maxlength: [500, 'Reason cannot exceed 500 characters'],
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'completed', 'cancelled', 'no-show'],
    default: 'pending'
  },
  queuePriority: {
    type: Number,
    enum: [1, 2, 3, 4],
    default: 4
  },
  reminderSent: {
    email24h: { type: Boolean, default: false },
    sms2h: { type: Boolean, default: false }
  },
  checkedIn: {
    type: Boolean,
    default: false
  },
  checkedInAt: {
    type: Date,
    default: null
  },
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  cancelledAt: {
    type: Date,
    default: null
  },
  cancellationReason: {
    type: String,
    maxlength: 300,
    default: null
  },
  reviews: [reviewSchema],
  googleEventId: {
    type: String,
    default: null
  },
  notes: {
    type: String,
    maxlength: 1000,
    default: null
  }
}, {
  timestamps: true
});

// Indexes for performance
appointmentSchema.index({ studentId: 1, date: -1 });
appointmentSchema.index({ facultyId: 1, date: 1 });
appointmentSchema.index({ status: 1, date: 1 });
appointmentSchema.index({ date: 1, startTime: 1 });

// Virtual for queue position display
appointmentSchema.virtual('priorityLabel').get(function () {
  const labels = { 1: 'Critical', 2: 'High', 3: 'Elevated', 4: 'Standard' };
  return labels[this.queuePriority] || 'Standard';
});

module.exports = mongoose.model('Appointment', appointmentSchema);
