const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  universityId: {
    type: String,
    required: [true, 'University ID is required'],
    unique: true,
    trim: true,
    uppercase: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  role: {
    type: String,
    enum: ['student', 'faculty', 'staff', 'admin'],
    default: 'student'
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  finalYearStatus: {
    type: Boolean,
    default: false
  },
  academicProbation: {
    type: Boolean,
    default: false
  },
  scholarshipDeadline: {
    type: Boolean,
    default: false
  },
  noShowCount: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  profileImage: {
    type: String,
    default: null
  },
  googleCalendarToken: {
    type: Object,
    default: null,
    select: false
  }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Get priority level for queue
userSchema.methods.getPriorityLevel = function () {
  if (this.scholarshipDeadline) return 1;
  if (this.finalYearStatus) return 2;
  if (this.academicProbation) return 3;
  return 4;
};

// Virtual for full display name
userSchema.virtual('displayName').get(function () {
  return `${this.name} (${this.universityId})`;
});

module.exports = mongoose.model('User', userSchema);
