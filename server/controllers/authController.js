const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { generateToken } = require('../middleware/auth');
const { validationResult } = require('express-validator');

// POST /api/auth/register
const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { name, email, universityId, password, role, department, phone, finalYearStatus } = req.body;

    const existingUser = await User.findOne({ $or: [{ email }, { universityId }] });
    if (existingUser) {
      return res.status(400).json({
        error: existingUser.email === email
          ? 'An account with this email already exists.'
          : 'This University ID is already registered.'
      });
    }

    const user = await User.create({
      name, email, universityId: universityId.toUpperCase(),
      password, role: role || 'student', department,
      phone, finalYearStatus: finalYearStatus || false
    });

    await AuditLog.create({
      userId: user._id, action: 'USER_REGISTER', entity: 'User',
      entityId: user._id, details: { role: user.role, department: user.department }
    });

    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: {
        _id: user._id, name: user.name, email: user.email,
        universityId: user.universityId, role: user.role,
        department: user.department, finalYearStatus: user.finalYearStatus
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Account deactivated. Please contact admin.' });
    }

    await AuditLog.create({
      userId: user._id, action: 'USER_LOGIN', entity: 'User',
      entityId: user._id,
      ipAddress: req.ip, userAgent: req.get('user-agent')
    });

    const token = generateToken(user._id);

    res.json({
      message: 'Login successful.',
      token,
      user: {
        _id: user._id, name: user.name, email: user.email,
        universityId: user.universityId, role: user.role,
        department: user.department, finalYearStatus: user.finalYearStatus,
        academicProbation: user.academicProbation, noShowCount: user.noShowCount
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/auth/logout
const logout = async (req, res) => {
  try {
    await AuditLog.create({
      userId: req.user._id, action: 'USER_LOGOUT',
      entity: 'User', entityId: req.user._id
    });
    res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/auth/me
const updateMe = async (req, res) => {
  try {
    const allowedFields = ['name', 'phone', 'department'];
    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true, runValidators: true
    });

    await AuditLog.create({
      userId: req.user._id, action: 'USER_UPDATE',
      entity: 'User', entityId: req.user._id, details: updates
    });

    res.json({ message: 'Profile updated.', user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { register, login, logout, getMe, updateMe };
