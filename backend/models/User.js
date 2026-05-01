// ============================================================
// User Model - Schema for user accounts and profiles
// ============================================================
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  // ── Authentication ───────────────────────────────────────
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false // Never returned in queries by default
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },

  // ── Physical Profile ─────────────────────────────────────
  age: {
    type: Number,
    min: [1, 'Age must be positive'],
    max: [120, 'Age seems invalid']
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', ''],
    default: ''
  },
  height: {
    type: Number, // in centimeters
    min: [50, 'Height too low'],
    max: [300, 'Height too high']
  },
  weight: {
    type: Number, // in kilograms
    min: [1, 'Weight too low'],
    max: [500, 'Weight too high']
  },
  activityLevel: {
    type: String,
    enum: ['sedentary', 'light', 'moderate', 'active', 'very_active', ''],
    default: ''
  },

  // ── Health Goals ─────────────────────────────────────────
  goal: {
    type: String,
    enum: ['weight_loss', 'weight_gain', 'maintain', ''],
    default: ''
  },
  dietaryPreference: {
    type: String,
    enum: ['veg', 'non_veg', 'vegan', ''],
    default: ''
  },

  // ── UI Preferences ───────────────────────────────────────
  theme: {
    type: String,
    enum: ['light', 'dark'],
    default: 'dark'
  },

  // ── Notifications ────────────────────────────────────────
  notifications: [{
    message: String,
    type: { type: String, enum: ['info', 'warning', 'success', 'danger'] },
    read: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
  }],

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// ── Hash password before saving ──────────────────────────────
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ── Compare password method ──────────────────────────────────
UserSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ── Calculate current BMI ─────────────────────────────────────
UserSchema.methods.getCurrentBMI = function() {
  if (!this.height || !this.weight) return null;
  const heightM = this.height / 100;
  return +(this.weight / (heightM * heightM)).toFixed(2);
};

module.exports = mongoose.model('User', UserSchema);
