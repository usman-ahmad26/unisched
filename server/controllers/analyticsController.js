const Appointment = require('../models/Appointment');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

// GET /api/analytics/peak-hours
const getPeakHours = async (req, res) => {
  try {
    const { department, startDate, endDate } = req.query;
    const match = { status: { $in: ['approved', 'completed', 'no-show'] } };
    if (department) match.department = department;
    if (startDate || endDate) {
      match.date = {};
      if (startDate) match.date.$gte = new Date(startDate);
      if (endDate) match.date.$lte = new Date(endDate);
    }

    const peakHours = await Appointment.aggregate([
      { $match: match },
      { $group: { _id: { $substr: ['$startTime', 0, 2] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { hour: '$_id', count: 1, _id: 0 } }
    ]);

    res.json({ peakHours });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/analytics/no-show-rates
const getNoShowRates = async (req, res) => {
  try {
    const { department } = req.query;
    const match = {};
    if (department) match.department = department;
    if (req.user.role === 'faculty') match.facultyId = req.user._id;

    const stats = await Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$facultyId',
          total: { $sum: 1 },
          noShows: { $sum: { $cond: [{ $eq: ['$status', 'no-show'] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'faculty'
        }
      },
      { $unwind: { path: '$faculty', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          facultyName: '$faculty.name',
          department: '$faculty.department',
          total: 1,
          noShows: 1,
          completed: 1,
          noShowRate: {
            $cond: [
              { $gt: ['$total', 0] },
              { $multiply: [{ $divide: ['$noShows', '$total'] }, 100] },
              0
            ]
          }
        }
      },
      { $sort: { noShowRate: -1 } }
    ]);

    res.json({ stats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/analytics/utilization
const getUtilization = async (req, res) => {
  try {
    const { startDate, endDate, department } = req.query;
    const match = {};
    if (department) match.department = department;
    // Faculty only see their own
    if (req.user.role === 'faculty') match.facultyId = req.user._id;
    if (startDate || endDate) {
      match.date = {};
      if (startDate) match.date.$gte = new Date(startDate);
      if (endDate) match.date.$lte = new Date(endDate);
    }

    const [
      totalAppointments,
      completedAppointments,
      cancelledAppointments,
      noShowAppointments,
      pendingAppointments,
      totalStudents,
      totalFaculty
    ] = await Promise.all([
      Appointment.countDocuments(match),
      Appointment.countDocuments({ ...match, status: 'completed' }),
      Appointment.countDocuments({ ...match, status: 'cancelled' }),
      Appointment.countDocuments({ ...match, status: 'no-show' }),
      Appointment.countDocuments({ ...match, status: { $in: ['pending', 'approved'] } }),
      User.countDocuments({ role: 'student', isActive: true }),
      User.countDocuments({ role: 'faculty', isActive: true })
    ]);

    const utilizationRate = totalAppointments > 0
      ? ((completedAppointments / totalAppointments) * 100).toFixed(1)
      : 0;

    res.json({
      summary: {
        totalAppointments, completedAppointments, cancelledAppointments,
        noShowAppointments, pendingAppointments, utilizationRate,
        totalStudents, totalFaculty
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/analytics/overview
const getOverview = async (req, res) => {
  try {
    // Fix: create separate Date objects, never mutate the same one
    const now = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Faculty only see their own data
    const ownerFilter = req.user.role === 'faculty' ? { facultyId: req.user._id } : {};

    const [
      totalThisWeek,
      completedThisWeek,
      noShowThisWeek,
      upcomingToday,
      departmentStats,
      recentBookings
    ] = await Promise.all([
      Appointment.countDocuments({ ...ownerFilter, date: { $gte: weekAgo } }),
      Appointment.countDocuments({ ...ownerFilter, status: 'completed', date: { $gte: weekAgo } }),
      Appointment.countDocuments({ ...ownerFilter, status: 'no-show', date: { $gte: weekAgo } }),
      Appointment.countDocuments({
        ...ownerFilter,
        status: { $in: ['pending', 'approved'] },
        date: { $gte: todayStart, $lte: todayEnd }
      }),
      Appointment.aggregate([
        { $match: { ...ownerFilter, date: { $gte: monthAgo } } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 }
      ]),
      Appointment.find({ ...ownerFilter })
        .populate('studentId', 'name universityId')
        .populate('facultyId', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .select('status date startTime reason createdAt studentId facultyId')
    ]);

    res.json({
      thisWeek: { total: totalThisWeek, completed: completedThisWeek, noShows: noShowThisWeek },
      upcomingToday,
      departmentStats,
      recentBookings
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/analytics/audit-logs (admin only)
const getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 30, action, userId } = req.query;
    const filter = {};
    if (action) filter.action = action;
    if (userId) filter.userId = userId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('userId', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      AuditLog.countDocuments(filter)
    ]);

    res.json({ logs, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getPeakHours, getNoShowRates, getUtilization, getOverview, getAuditLogs };
