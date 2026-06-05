const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      'USER_REGISTER', 'USER_LOGIN', 'USER_LOGOUT', 'USER_UPDATE',
      'USER_DEACTIVATE', 'USER_ACTIVATE',
      'APPOINTMENT_BOOK', 'APPOINTMENT_CANCEL', 'APPOINTMENT_RESCHEDULE',
      'APPOINTMENT_APPROVE', 'APPOINTMENT_REJECT', 'APPOINTMENT_COMPLETE',
      'APPOINTMENT_NO_SHOW', 'APPOINTMENT_CHECKIN',
      'SLOT_CREATE', 'SLOT_UPDATE', 'SLOT_BLOCK', 'SLOT_DELETE',
      'REVIEW_SUBMIT', 'REPORT_EXPORT', 'SYSTEM_ACTION'
    ]
  },
  entity: {
    type: String,
    enum: ['User', 'Appointment', 'Slot', 'System'],
    required: true
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ipAddress: {
    type: String,
    default: null
  },
  userAgent: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
