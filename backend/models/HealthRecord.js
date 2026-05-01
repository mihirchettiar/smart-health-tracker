// ============================================================
// HealthRecord Model - BMI logs and health tracking data
// ============================================================
const mongoose = require('mongoose');

const HealthRecordSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // ── Measurements ─────────────────────────────────────────
  weight: {
    type: Number,
    required: [true, 'Weight is required'],
    min: [1, 'Weight must be positive'],
    max: [500, 'Weight seems too high']
  },
  height: {
    type: Number,
    required: [true, 'Height is required'],
    min: [50, 'Height too low'],
    max: [300, 'Height too high']
  },

  // ── Calculated Values ────────────────────────────────────
  bmi: {
    type: Number,
    required: true
  },
  bmiCategory: {
    type: String,
    enum: ['Underweight', 'Normal', 'Overweight', 'Obese'],
    required: true
  },

  // ── Additional Health Metrics (optional) ─────────────────
  bloodPressure: {
    systolic: Number,
    diastolic: Number
  },
  heartRate: Number,
  waterIntake: Number,    // liters per day
  sleepHours: Number,     // hours per day
  stepsCount: Number,

  // ── Notes ─────────────────────────────────────────────────
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },

  recordedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { timestamps: true });

// ── Static method to calculate BMI ──────────────────────────
HealthRecordSchema.statics.calculateBMI = function(weight, height) {
  const heightM = height / 100;
  return +(weight / (heightM * heightM)).toFixed(2);
};

// ── Static method to get BMI category ───────────────────────
HealthRecordSchema.statics.getBMICategory = function(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
};

module.exports = mongoose.model('HealthRecord', HealthRecordSchema);
