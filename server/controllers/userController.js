const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

// GET /api/users
const getUsers = async (req, res) => {
  try {
    const { role, department, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (department) filter.department = department;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { universityId: { $regex: search, $options: 'i' } }
      ];
    }
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(filter)
    ]);
    res.json({ users, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/users/:id
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/users/:id
const updateUser = async (req, res) => {
  try {
    const allowedAdmin = ['role', 'department', 'isActive', 'finalYearStatus', 'academicProbation', 'scholarshipDeadline'];
    const updates = {};
    allowedAdmin.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const action = updates.isActive === false ? 'USER_DEACTIVATE' : updates.isActive === true ? 'USER_ACTIVATE' : 'USER_UPDATE';
    await AuditLog.create({
      userId: req.user._id, action, entity: 'User',
      entityId: user._id, details: updates
    });

    res.json({ message: 'User updated.', user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/users/faculty/list — public list for booking
const getFacultyList = async (req, res) => {
  try {
    const { department } = req.query;
    const filter = { role: 'faculty', isActive: true };
    if (department) filter.department = department;
    const faculty = await User.find(filter).select('name email department').sort({ name: 1 });
    res.json({ faculty });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getUsers, getUserById, updateUser, getFacultyList };
