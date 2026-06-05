const Slot = require('../models/Slot');
const AuditLog = require('../models/AuditLog');

// POST /api/slots — create one or batch slots
const createSlots = async (req, res) => {
  try {
    const { slots } = req.body; // array of slot objects
    if (!slots || !Array.isArray(slots) || slots.length === 0) {
      return res.status(400).json({ error: 'Provide an array of slot objects.' });
    }

    const toCreate = slots.map(s => ({
      ...s,
      facultyId: req.user._id,
      department: req.user.department
    }));

    const created = await Slot.insertMany(toCreate, { ordered: false });

    await AuditLog.create({
      userId: req.user._id, action: 'SLOT_CREATE',
      entity: 'Slot', details: { count: created.length }
    });

    res.status(201).json({ message: `${created.length} slot(s) created.`, slots: created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/slots
const getSlots = async (req, res) => {
  try {
    const { facultyId, date, department, available } = req.query;
    const filter = {};

    if (facultyId) filter.facultyId = facultyId;
    else if (req.user.role === 'faculty') filter.facultyId = req.user._id;

    if (date) {
      const d = new Date(date);
      const next = new Date(d); next.setDate(next.getDate() + 1);
      filter.date = { $gte: d, $lt: next };
    } else {
      // Default: upcoming slots only
      filter.date = { $gte: new Date() };
    }

    if (department) filter.department = department;
    if (available === 'true') {
      filter.isAvailable = true;
      filter.isBlocked = false;
    }

    const slots = await Slot.find(filter)
      .populate('facultyId', 'name email department')
      .sort({ date: 1, startTime: 1 });

    res.json({ slots });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/slots/:id
const updateSlot = async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: 'Slot not found.' });
    if (slot.facultyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    const allowed = ['startTime', 'endTime', 'isAvailable', 'maxBookings'];
    allowed.forEach(f => { if (req.body[f] !== undefined) slot[f] = req.body[f]; });
    await slot.save();

    await AuditLog.create({
      userId: req.user._id, action: 'SLOT_UPDATE',
      entity: 'Slot', entityId: slot._id
    });

    res.json({ message: 'Slot updated.', slot });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/slots/block/:id
const blockSlot = async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: 'Slot not found.' });
    if (slot.facultyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    slot.isBlocked = !slot.isBlocked;
    slot.blockReason = slot.isBlocked ? (req.body.reason || 'Blocked by faculty') : null;
    await slot.save();

    await AuditLog.create({
      userId: req.user._id, action: 'SLOT_BLOCK',
      entity: 'Slot', entityId: slot._id,
      details: { blocked: slot.isBlocked, reason: slot.blockReason }
    });

    res.json({ message: `Slot ${slot.isBlocked ? 'blocked' : 'unblocked'}.`, slot });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE /api/slots/:id
const deleteSlot = async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: 'Slot not found.' });
    if (slot.facultyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    if (slot.currentBookings > 0) {
      return res.status(400).json({ error: 'Cannot delete a slot with active bookings.' });
    }
    await slot.deleteOne();
    await AuditLog.create({
      userId: req.user._id, action: 'SLOT_DELETE',
      entity: 'Slot', entityId: slot._id
    });
    res.json({ message: 'Slot deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { createSlots, getSlots, updateSlot, blockSlot, deleteSlot };
