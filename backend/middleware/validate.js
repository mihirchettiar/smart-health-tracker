// ============================================================
// Input Validation Schemas (Joi)
// ============================================================
const Joi = require('joi');

// ── Auth Validators ──────────────────────────────────────────
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(100).required(),
  confirmPassword: Joi.string().valid(Joi.ref('password')).required()
    .messages({ 'any.only': 'Passwords do not match' })
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

// ── Profile Validators ───────────────────────────────────────
const profileSchema = Joi.object({
  name: Joi.string().min(2).max(50),
  age: Joi.number().integer().min(1).max(120),
  gender: Joi.string().valid('male', 'female', 'other', ''),
  height: Joi.number().min(50).max(300),
  weight: Joi.number().min(1).max(500),
  activityLevel: Joi.string().valid('sedentary', 'light', 'moderate', 'active', 'very_active', ''),
  goal: Joi.string().valid('weight_loss', 'weight_gain', 'maintain', ''),
  dietaryPreference: Joi.string().valid('veg', 'non_veg', 'vegan', ''),
  theme: Joi.string().valid('light', 'dark')
});

// ── Health Record Validators ─────────────────────────────────
const healthRecordSchema = Joi.object({
  weight: Joi.number().min(1).max(500).required(),
  height: Joi.number().min(50).max(300).required(),
  bloodPressure: Joi.object({
    systolic: Joi.number().min(50).max(250),
    diastolic: Joi.number().min(30).max(150)
  }),
  heartRate: Joi.number().min(30).max(250),
  waterIntake: Joi.number().min(0).max(20),
  sleepHours: Joi.number().min(0).max(24),
  stepsCount: Joi.number().min(0).max(100000),
  notes: Joi.string().max(500).allow(''),
  recordedAt: Joi.date()
});

// ── Validation Middleware Factory ────────────────────────────
const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    const messages = error.details.map(d => d.message).join(', ');
    return res.status(400).json({ error: messages });
  }
  next();
};

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  profileSchema,
  healthRecordSchema
};
