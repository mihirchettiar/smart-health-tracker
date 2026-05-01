// ============================================================
// MealPlan Model - AI-generated meal recommendations
// ============================================================
const mongoose = require('mongoose');

const MealSchema = new mongoose.Schema({
  name: String,
  calories: Number,
  protein: Number,  // grams
  carbs: Number,    // grams
  fat: Number,      // grams
  description: String,
  ingredients: [String]
}, { _id: false });

const MealPlanSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // ── Context at time of generation ────────────────────────
  bmi: { type: Number, required: true },
  bmiCategory: { type: String, required: true },
  goal: { type: String, required: true },
  dietaryPreference: { type: String, required: true },

  // ── Daily Meal Plan ───────────────────────────────────────
  breakfast: MealSchema,
  lunch: MealSchema,
  dinner: MealSchema,
  snacks: [MealSchema],

  // ── Daily Totals ─────────────────────────────────────────
  totalCalories: Number,
  totalProtein: Number,
  totalCarbs: Number,
  totalFat: Number,

  // ── AI Info ──────────────────────────────────────────────
  generatedBy: {
    type: String,
    enum: ['openai', 'rule_based'],
    default: 'rule_based'
  },
  tips: [String],

  // ── Cache Key ────────────────────────────────────────────
  cacheKey: { type: String, index: true },

  generatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('MealPlan', MealPlanSchema);
