const cron = require('node-cron');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const { send24hReminder, sendNoShowPenaltyEmail } = require('./emailService');
const { sendSMSReminder } = require('./smsService');

// Send 24-hour email reminders — runs every day at 8 AM
const schedule24hReminders = () => {
  cron.schedule('0 8 * * *', async () => {
    console.log('🔔 Running 24h reminder cron job...');
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const nextDay = new Date(tomorrow);
      nextDay.setDate(nextDay.getDate() + 1);

      const appointments = await Appointment.find({
        date: { $gte: tomorrow, $lt: nextDay },
        status: { $in: ['pending', 'approved'] },
        'reminderSent.email24h': false
      }).populate('studentId', 'name email phone')
        .populate('facultyId', 'name');

      for (const apt of appointments) {
        try {
          await send24hReminder(apt.studentId, apt.facultyId, apt);
          apt.reminderSent.email24h = true;
          await apt.save();
          console.log(`✉️  24h reminder sent to ${apt.studentId.email}`);
        } catch (err) {
          console.error(`Failed 24h reminder for ${apt._id}:`, err.message);
        }
      }
      console.log(`✅ 24h reminders: processed ${appointments.length} appointments`);
    } catch (err) {
      console.error('24h reminder cron error:', err.message);
    }
  }, { timezone: 'Asia/Karachi' });
};

// Send 2-hour SMS reminders — runs every hour
const schedule2hSMSReminders = () => {
  cron.schedule('0 * * * *', async () => {
    console.log('📱 Running 2h SMS reminder cron job...');
    try {
      const twoHoursFromNow = new Date(Date.now() + 2 * 60 * 60 * 1000);
      const twoHoursAndHalf = new Date(Date.now() + 2.5 * 60 * 60 * 1000);

      const appointments = await Appointment.find({
        date: {
          $gte: new Date(twoHoursFromNow.toDateString()),
          $lte: new Date(twoHoursAndHalf.toDateString())
        },
        status: { $in: ['pending', 'approved'] },
        'reminderSent.sms2h': false
      }).populate('studentId', 'name phone').populate('facultyId', 'name');

      for (const apt of appointments) {
        if (!apt.studentId.phone) continue;
        try {
          await sendSMSReminder(apt.studentId.phone, apt.studentId.name, apt.facultyId.name, apt.startTime);
          apt.reminderSent.sms2h = true;
          await apt.save();
        } catch (err) {
          console.error(`SMS reminder failed for ${apt._id}:`, err.message);
        }
      }
    } catch (err) {
      console.error('SMS reminder cron error:', err.message);
    }
  });
};

// Detect no-shows — runs every 15 minutes
const scheduleNoShowDetection = () => {
  cron.schedule('*/15 * * * *', async () => {
    try {
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
      const today = new Date();

      // Find approved appointments from today that started 10+ minutes ago and nobody checked in
      const missedAppointments = await Appointment.find({
        date: {
          $gte: new Date(today.setHours(0, 0, 0, 0)),
          $lt: new Date(today.setHours(23, 59, 59))
        },
        status: 'approved',
        checkedIn: false,
        startTime: { $lte: `${tenMinutesAgo.getHours().toString().padStart(2, '0')}:${tenMinutesAgo.getMinutes().toString().padStart(2, '0')}` }
      }).populate('studentId', 'name email phone noShowCount');

      for (const apt of missedAppointments) {
        try {
          apt.status = 'no-show';
          await apt.save();
          await User.findByIdAndUpdate(apt.studentId._id, { $inc: { noShowCount: 1 } });
          const updatedStudent = await User.findById(apt.studentId._id).select('noShowCount');
          await sendNoShowPenaltyEmail({ ...apt.studentId._doc, noShowCount: updatedStudent.noShowCount }, apt);
          console.log(`⚠️  No-show recorded for ${apt.studentId.email}`);
        } catch (err) {
          console.error(`No-show processing failed for ${apt._id}:`, err.message);
        }
      }
    } catch (err) {
      console.error('No-show detection cron error:', err.message);
    }
  });
};

const startReminderCron = () => {
  schedule24hReminders();
  schedule2hSMSReminders();
  scheduleNoShowDetection();
  console.log('⏰ Cron jobs started: 24h reminders, SMS reminders, no-show detection');
};

module.exports = { startReminderCron };
