let twilioClient;

const getClient = () => {
  if (!twilioClient && process.env.TWILIO_SID && process.env.TWILIO_TOKEN) {
    const twilio = require('twilio');
    twilioClient = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
  }
  return twilioClient;
};

const sendSMSReminder = async (phone, studentName, facultyName, startTime) => {
  const client = getClient();
  if (!client || !process.env.TWILIO_PHONE) {
    console.log('SMS service not configured — skipping SMS reminder');
    return;
  }

  const message = `UniSched Reminder: Hi ${studentName}, your appointment with ${facultyName} is in 2 hours at ${startTime}. Please arrive on time or cancel via UniSched if you cannot attend.`;

  await client.messages.create({
    body: message,
    from: process.env.TWILIO_PHONE,
    to: phone
  });
};

const sendSMSNotification = async (phone, message) => {
  const client = getClient();
  if (!client || !process.env.TWILIO_PHONE) return;
  await client.messages.create({ body: message, from: process.env.TWILIO_PHONE, to: phone });
};

module.exports = { sendSMSReminder, sendSMSNotification };
