const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-PK', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
};

const emailTemplate = (title, body) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; }
    .header { background: #1a56db; color: white; padding: 24px 32px; }
    .header h1 { margin: 0; font-size: 22px; }
    .header p { margin: 4px 0 0; opacity: 0.8; font-size: 13px; }
    .body { padding: 32px; color: #1f2937; line-height: 1.6; }
    .detail-box { background: #f0f7ff; border-left: 4px solid #1a56db; padding: 16px 20px; border-radius: 6px; margin: 20px 0; }
    .detail-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #e5e7eb; }
    .label { color: #6b7280; font-size: 13px; }
    .value { font-weight: bold; color: #111827; font-size: 13px; }
    .footer { background: #f9fafb; padding: 16px 32px; color: #9ca3af; font-size: 12px; text-align: center; }
    .priority-badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: bold; }
    .p1 { background: #fee2e2; color: #dc2626; }
    .p2 { background: #fff7ed; color: #d97706; }
    .p4 { background: #f0fdf4; color: #059669; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>UniSched</h1>
      <p>Smart University Appointment System — BNU Lahore</p>
    </div>
    <div class="body">
      ${body}
    </div>
    <div class="footer">
      <p>This is an automated message from UniSched. Do not reply to this email.</p>
      <p>Beaconhouse National University, Lahore | CSC-328 Project</p>
    </div>
  </div>
</body>
</html>
`;

// Booking confirmation email
const sendBookingConfirmation = async (student, faculty, appointment) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('⚠️  Email not configured — skipping booking confirmation');
    return;
  }
  try {
    const transporter = createTransporter();
    await transporter.verify();

    const priorityLabels = { 1: 'Critical', 2: 'High', 3: 'Elevated', 4: 'Standard' };
    const priorityClass = appointment.queuePriority <= 2 ? 'p1' : appointment.queuePriority === 3 ? 'p2' : 'p4';

    const body = `
      <h2>Appointment Confirmed ✅</h2>
      <p>Dear <strong>${student.name}</strong>, your appointment has been successfully booked.</p>
      <div class="detail-box">
        <div class="detail-row"><span class="label">Faculty</span><span class="value">${faculty.name}</span></div>
        <div class="detail-row"><span class="label">Department</span><span class="value">${appointment.department}</span></div>
        <div class="detail-row"><span class="label">Date</span><span class="value">${formatDate(appointment.date)}</span></div>
        <div class="detail-row"><span class="label">Time</span><span class="value">${appointment.startTime} – ${appointment.endTime}</span></div>
        <div class="detail-row"><span class="label">Reason</span><span class="value">${appointment.reason}</span></div>
        <div class="detail-row"><span class="label">Priority</span><span class="value"><span class="priority-badge ${priorityClass}">${priorityLabels[appointment.queuePriority]}</span></span></div>
      </div>
      <p>Please arrive on time. You can check in via UniSched once you arrive. Missing your appointment without cancelling will result in a no-show penalty.</p>
      <p>You will receive a reminder 24 hours and 2 hours before your appointment.</p>
    `;

    await transporter.sendMail({
      from: `"UniSched BNU" <${process.env.EMAIL_USER}>`,
      to: student.email,
      subject: `✅ Appointment Confirmed — ${formatDate(appointment.date)} at ${appointment.startTime}`,
      html: emailTemplate('Appointment Confirmed', body)
    });

    console.log(`✅ Booking confirmation sent to ${student.email}`);
  } catch (err) {
    console.error('❌ sendBookingConfirmation failed:', err.message);
  }
};

// 24-hour reminder email
const send24hReminder = async (student, faculty, appointment) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
  try {
    const transporter = createTransporter();

    const body = `
      <h2>Appointment Reminder ⏰</h2>
      <p>Dear <strong>${student.name}</strong>, this is a reminder that you have an appointment <strong>tomorrow</strong>.</p>
      <div class="detail-box">
        <div class="detail-row"><span class="label">Faculty</span><span class="value">${faculty.name}</span></div>
        <div class="detail-row"><span class="label">Date</span><span class="value">${formatDate(appointment.date)}</span></div>
        <div class="detail-row"><span class="label">Time</span><span class="value">${appointment.startTime} – ${appointment.endTime}</span></div>
      </div>
      <p>If you cannot attend, please cancel at least 1 hour before to avoid a no-show penalty.</p>
    `;

    await transporter.sendMail({
      from: `"UniSched BNU" <${process.env.EMAIL_USER}>`,
      to: student.email,
      subject: `⏰ Reminder: Appointment Tomorrow at ${appointment.startTime}`,
      html: emailTemplate('Appointment Reminder', body)
    });

    console.log(`✅ 24h reminder sent to ${student.email}`);
  } catch (err) {
    console.error('❌ send24hReminder failed:', err.message);
  }
};

// Cancellation email
const sendCancellationEmail = async (student, appointment) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
  try {
    const transporter = createTransporter();

    const body = `
      <h2>Appointment Cancelled</h2>
      <p>Dear <strong>${student.name}</strong>, your appointment on <strong>${formatDate(appointment.date)}</strong> at <strong>${appointment.startTime}</strong> has been cancelled.</p>
      ${appointment.cancellationReason ? `<p>Reason: ${appointment.cancellationReason}</p>` : ''}
      <p>You can book a new appointment through UniSched.</p>
    `;

    await transporter.sendMail({
      from: `"UniSched BNU" <${process.env.EMAIL_USER}>`,
      to: student.email,
      subject: `Appointment Cancelled — ${formatDate(appointment.date)}`,
      html: emailTemplate('Appointment Cancelled', body)
    });

    console.log(`✅ Cancellation email sent to ${student.email}`);
  } catch (err) {
    console.error('❌ sendCancellationEmail failed:', err.message);
  }
};

// No-show penalty email
const sendNoShowPenaltyEmail = async (student, appointment) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
  try {
    const transporter = createTransporter();

    const body = `
      <h2>No-Show Recorded ⚠️</h2>
      <p>Dear <strong>${student.name}</strong>, you did not check in for your appointment on <strong>${formatDate(appointment.date)}</strong> at <strong>${appointment.startTime}</strong>.</p>
      <p>A no-show has been recorded on your account. Repeated no-shows may affect your queue priority.</p>
      <p>Current no-show count: <strong>${student.noShowCount}</strong></p>
      <p>Please ensure you cancel appointments you cannot attend to allow others to use the slot.</p>
    `;

    await transporter.sendMail({
      from: `"UniSched BNU" <${process.env.EMAIL_USER}>`,
      to: student.email,
      subject: '⚠️ No-Show Penalty Notice — UniSched',
      html: emailTemplate('No-Show Notice', body)
    });

    console.log(`✅ No-show penalty email sent to ${student.email}`);
  } catch (err) {
    console.error('❌ sendNoShowPenaltyEmail failed:', err.message);
  }
};

module.exports = { sendBookingConfirmation, send24hReminder, sendCancellationEmail, sendNoShowPenaltyEmail };
