const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const appointmentRoutes = require('./routes/appointments');
const slotRoutes = require('./routes/slots');
const analyticsRoutes = require('./routes/analytics');
const userRoutes = require('./routes/users');

const { startReminderCron } = require('./services/cronJobs');

const app = express();

// Security middleware
app.use(helmet());
app.use(morgan('dev'));

// CORS
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));

// Rate limiting — auth routes only (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { error: 'Too many login attempts, please try again later.' }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/users', userRoutes);

// TEMPORARY EMAIL TEST ROUTE — remove after testing
app.get('/api/test-email', async (req, res) => {
  const nodemailer = require('nodemailer');
  console.log('EMAIL_USER:', process.env.EMAIL_USER);
  console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? '✅ loaded (' + process.env.EMAIL_PASS.length + ' chars)' : '❌ MISSING');

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return res.json({ error: '❌ EMAIL_USER or EMAIL_PASS missing from .env' });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      },
      tls: { rejectUnauthorized: false }
    });

    await transporter.verify();
    console.log('✅ SMTP connection verified');

    await transporter.sendMail({
      from: `"UniSched" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: '✅ UniSched Email Test',
      text: 'If you see this, email is working correctly!'
    });

    res.json({ success: '✅ Email sent! Check inbox of ' + process.env.EMAIL_USER });
  } catch (err) {
    console.error('❌ Email test failed:', err.message);
    res.json({ error: '❌ ' + err.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), service: 'UniSched API' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    startReminderCron();
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`🚀 UniSched server running on port ${PORT}`));
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

module.exports = app;
