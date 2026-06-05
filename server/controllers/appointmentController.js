const Appointment = require('../models/Appointment');
const Slot = require('../models/Slot');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { sendBookingConfirmation, sendCancellationEmail } = require('../services/emailService');

// GET /api/appointments
const getAppointments = async (req, res) => {
  try {
    const { status, date, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (req.user.role === 'student') filter.studentId = req.user._id;
    else if (req.user.role === 'faculty') filter.facultyId = req.user._id;
    else if (req.user.role === 'staff') filter.department = req.user.department;

    if (status) filter.status = status;
    if (date) {
      const d = new Date(date);
      const next = new Date(d); next.setDate(next.getDate() + 1);
      filter.date = { $gte: d, $lt: next };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate('studentId', 'name email universityId department finalYearStatus queuePriority')
        .populate('facultyId', 'name email department')
        .sort({ date: 1, startTime: 1, queuePriority: 1 })
        .skip(skip).limit(parseInt(limit)),
      Appointment.countDocuments(filter)
    ]);

    res.json({ appointments, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/appointments/history
const getHistory = async (req, res) => {
  try {
    const filter = { status: { $in: ['completed', 'cancelled', 'no-show'] } };
    if (req.user.role === 'student') filter.studentId = req.user._id;
    else if (req.user.role === 'faculty') filter.facultyId = req.user._id;

    const appointments = await Appointment.find(filter)
      .populate('studentId', 'name email universityId')
      .populate('facultyId', 'name email department')
      .sort({ date: -1 })
      .limit(50);

    res.json({ appointments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/appointments/queue
const getQueuePosition = async (req, res) => {
  try {
    const { facultyId, date } = req.query;
    if (!facultyId || !date) return res.status(400).json({ error: 'facultyId and date are required.' });

    const d = new Date(date);
    const next = new Date(d); next.setDate(next.getDate() + 1);

    const queuedAppointments = await Appointment.find({
      facultyId, date: { $gte: d, $lt: next },
      status: { $in: ['pending', 'approved'] }
    }).sort({ queuePriority: 1, createdAt: 1 });

    const myPosition = queuedAppointments.findIndex(
      a => a.studentId.toString() === req.user._id.toString()
    );

    res.json({
      position: myPosition >= 0 ? myPosition + 1 : null,
      total: queuedAppointments.length,
      queue: queuedAppointments.map((a, i) => ({
        position: i + 1,
        isMe: a.studentId.toString() === req.user._id.toString(),
        startTime: a.startTime,
        priority: a.queuePriority
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/appointments
const bookAppointment = async (req, res) => {
  try {
    const { slotId, reason, notes } = req.body;
    if (!slotId || !reason) return res.status(400).json({ error: 'slotId and reason are required.' });

    const slot = await Slot.findById(slotId).populate('facultyId', 'name email department');
    if (!slot) return res.status(404).json({ error: 'Slot not found.' });
    if (!slot.isAvailable || slot.isBlocked) return res.status(400).json({ error: 'Slot is not available.' });
    if (slot.currentBookings >= slot.maxBookings) return res.status(400).json({ error: 'Slot is fully booked.' });

    // Check for duplicate booking
    const existing = await Appointment.findOne({
      studentId: req.user._id, slotId,
      status: { $in: ['pending', 'approved'] }
    });
    if (existing) return res.status(400).json({ error: 'You already have a booking for this slot.' });

    const student = await User.findById(req.user._id);
    const priority = student.getPriorityLevel();

    const appointment = await Appointment.create({
      studentId: req.user._id,
      facultyId: slot.facultyId._id,
      slotId: slot._id,
      department: slot.department,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      reason, notes,
      queuePriority: priority
    });

    // Increment slot booking count
    await Slot.findByIdAndUpdate(slotId, { $inc: { currentBookings: 1 } });

    await AuditLog.create({
      userId: req.user._id, action: 'APPOINTMENT_BOOK', entity: 'Appointment',
      entityId: appointment._id, details: { facultyId: slot.facultyId._id, date: slot.date }
    });

   
    // Send confirmation email
try {
  console.log('📧 Attempting to send confirmation email to:', student.email);
  await sendBookingConfirmation(student, slot.facultyId, appointment);
  console.log('✅ Confirmation email sent successfully to:', student.email);
} catch (emailErr) {
  console.error('❌ Email error details:', emailErr.message);
  console.error('❌ Email error full:', emailErr);
}

    const populated = await Appointment.findById(appointment._id)
      .populate('studentId', 'name email universityId')
      .populate('facultyId', 'name email department');

    res.status(201).json({ message: 'Appointment booked successfully.', appointment: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/appointments/:id
const updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes, cancellationReason } = req.body;

    const appointment = await Appointment.findById(id)
      .populate('studentId', 'name email')
      .populate('facultyId', 'name email');

    if (!appointment) return res.status(404).json({ error: 'Appointment not found.' });

    // Permission check
    const isOwner = appointment.studentId._id.toString() === req.user._id.toString();
    const isFaculty = appointment.facultyId._id.toString() === req.user._id.toString();
    const isAdminOrStaff = ['admin', 'staff'].includes(req.user.role);

    if (!isOwner && !isFaculty && !isAdminOrStaff) {
      return res.status(403).json({ error: 'Not authorized to update this appointment.' });
    }

    const updates = {};
    if (status) {
      updates.status = status;
      if (status === 'cancelled') {
        updates.cancelledBy = req.user._id;
        updates.cancelledAt = new Date();
        updates.cancellationReason = cancellationReason || null;
        await Slot.findByIdAndUpdate(appointment.slotId, { $inc: { currentBookings: -1 } });
      }
      if (status === 'no-show') {
        await User.findByIdAndUpdate(appointment.studentId._id, { $inc: { noShowCount: 1 } });
      }
    }
    if (notes !== undefined) updates.notes = notes;

    const updated = await Appointment.findByIdAndUpdate(id, updates, { new: true })
      .populate('studentId', 'name email universityId')
      .populate('facultyId', 'name email department');

    const actionMap = {
      approved: 'APPOINTMENT_APPROVE', rejected: 'APPOINTMENT_REJECT',
      completed: 'APPOINTMENT_COMPLETE', cancelled: 'APPOINTMENT_CANCEL',
      'no-show': 'APPOINTMENT_NO_SHOW'
    };
    if (actionMap[status]) {
      await AuditLog.create({
        userId: req.user._id, action: actionMap[status],
        entity: 'Appointment', entityId: appointment._id
      });
    }

    if (status === 'cancelled') {
      try { await sendCancellationEmail(appointment.studentId, appointment); } catch (e) {}
    }

    res.json({ message: 'Appointment updated.', appointment: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE /api/appointments/:id
const cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found.' });

    const isOwner = appointment.studentId.toString() === req.user._id.toString();
    const isAdminOrStaff = ['admin', 'staff'].includes(req.user.role);
    if (!isOwner && !isAdminOrStaff) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    if (['completed', 'no-show'].includes(appointment.status)) {
      return res.status(400).json({ error: 'Cannot cancel a completed or no-show appointment.' });
    }

    appointment.status = 'cancelled';
    appointment.cancelledBy = req.user._id;
    appointment.cancelledAt = new Date();
    appointment.cancellationReason = req.body.reason || null;
    await appointment.save();

    await Slot.findByIdAndUpdate(appointment.slotId, { $inc: { currentBookings: -1 } });

    await AuditLog.create({
      userId: req.user._id, action: 'APPOINTMENT_CANCEL',
      entity: 'Appointment', entityId: appointment._id
    });

    res.json({ message: 'Appointment cancelled successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/appointments/:id/checkin
const checkIn = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found.' });
    if (appointment.studentId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    appointment.checkedIn = true;
    appointment.checkedInAt = new Date();
    appointment.status = 'approved';
    await appointment.save();
    await AuditLog.create({
      userId: req.user._id, action: 'APPOINTMENT_CHECKIN',
      entity: 'Appointment', entityId: appointment._id
    });
    res.json({ message: 'Checked in successfully.', appointment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/appointments/:id/review
const submitReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found.' });
    if (appointment.status !== 'completed') {
      return res.status(400).json({ error: 'Can only review completed appointments.' });
    }
    const isStudent = appointment.studentId.toString() === req.user._id.toString();
    const isFaculty = appointment.facultyId.toString() === req.user._id.toString();
    if (!isStudent && !isFaculty) return res.status(403).json({ error: 'Not authorized.' });

    appointment.reviews.push({
      author: req.user._id, authorRole: req.user.role, rating, comment
    });
    await appointment.save();
    await AuditLog.create({
      userId: req.user._id, action: 'REVIEW_SUBMIT',
      entity: 'Appointment', entityId: appointment._id
    });
    res.json({ message: 'Review submitted.', appointment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getAppointments, getHistory, getQueuePosition, bookAppointment, updateAppointment, cancelAppointment, checkIn, submitReview };
