// ============================================================
// Health Controller - BMI CRUD + Analytics
// ============================================================
const HealthRecord = require('../models/HealthRecord');
const User = require('../models/User');

// ── Create health record ──────────────────────────────────────
const createRecord = async (req, res, next) => {
  try {
    const { weight, height, bloodPressure, heartRate, waterIntake, sleepHours, stepsCount, notes } = req.body;

    // Calculate BMI
    const bmi = HealthRecord.calculateBMI(weight, height);
    const bmiCategory = HealthRecord.getBMICategory(bmi);

    const record = await HealthRecord.create({
      user: req.user._id,
      weight, height, bmi, bmiCategory,
      bloodPressure, heartRate, waterIntake, sleepHours, stepsCount, notes
    });

    // Update user's current weight/height
    await User.findByIdAndUpdate(req.user._id, { weight, height });

    // Push notification
    const notif = getNotification(bmiCategory, bmi);
    await User.findByIdAndUpdate(req.user._id, {
      $push: { notifications: { $each: [notif], $slice: -20 } }
    });

    res.status(201).json({ message: 'Health record added', record });
  } catch (err) {
    next(err);
  }
};

// ── Get all records (paginated + filtered) ────────────────────
const getRecords = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = { user: req.user._id };

    if (req.query.startDate || req.query.endDate) {
      filter.recordedAt = {};
      if (req.query.startDate) filter.recordedAt.$gte = new Date(req.query.startDate);
      if (req.query.endDate) filter.recordedAt.$lte = new Date(req.query.endDate);
    }

    if (req.query.category) filter.bmiCategory = req.query.category;

    const [records, total] = await Promise.all([
      HealthRecord.find(filter).sort({ recordedAt: -1 }).skip(skip).limit(limit),
      HealthRecord.countDocuments(filter)
    ]);

    res.json({
      records,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalRecords: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (err) {
    next(err);
  }
};

// ── Get single record ─────────────────────────────────────────
const getRecord = async (req, res, next) => {
  try {
    const record = await HealthRecord.findOne({
      _id: req.params.id,
      user: req.user._id
    });
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json({ record });
  } catch (err) {
    next(err);
  }
};

// ── Update record ─────────────────────────────────────────────
const updateRecord = async (req, res, next) => {
  try {
    const { weight, height, bloodPressure, heartRate, waterIntake, sleepHours, stepsCount, notes } = req.body;

    const updates = { bloodPressure, heartRate, waterIntake, sleepHours, stepsCount, notes };

    // Recalculate BMI if weight/height updated
    if (weight || height) {
      const record = await HealthRecord.findById(req.params.id);
      const newWeight = weight || record.weight;
      const newHeight = height || record.height;
      updates.weight = newWeight;
      updates.height = newHeight;
      updates.bmi = HealthRecord.calculateBMI(newWeight, newHeight);
      updates.bmiCategory = HealthRecord.getBMICategory(updates.bmi);
    }

    // Remove undefined values
    Object.keys(updates).forEach(k => updates[k] === undefined && delete updates[k]);

    const record = await HealthRecord.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!record) return res.status(404).json({ error: 'Record not found' });

    res.json({ message: 'Record updated', record });
  } catch (err) {
    next(err);
  }
};

// ── Delete record ─────────────────────────────────────────────
const deleteRecord = async (req, res, next) => {
  try {
    const record = await HealthRecord.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json({ message: 'Record deleted' });
  } catch (err) {
    next(err);
  }
};

// ── Get analytics / dashboard stats ──────────────────────────
const getAnalytics = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const days = parseInt(req.query.days) || 30;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const records = await HealthRecord.find({
      user: userId,
      recordedAt: { $gte: since }
    }).sort({ recordedAt: 1 });

    if (records.length === 0) {
      return res.json({ analytics: null, message: 'No records found for the period' });
    }

    const bmis = records.map(r => r.bmi);
    const weights = records.map(r => r.weight);
    const latest = records[records.length - 1];
    const earliest = records[0];

    const analytics = {
      // Trend data for charts
      bmiTrend: records.map(r => ({
        date: r.recordedAt,
        bmi: r.bmi,
        weight: r.weight,
        category: r.bmiCategory
      })),
      // Summary stats
      current: {
        bmi: latest.bmi,
        weight: latest.weight,
        category: latest.bmiCategory
      },
      average: {
        bmi: +(bmis.reduce((a, b) => a + b, 0) / bmis.length).toFixed(2),
        weight: +(weights.reduce((a, b) => a + b, 0) / weights.length).toFixed(2)
      },
      change: {
        bmi: +(latest.bmi - earliest.bmi).toFixed(2),
        weight: +(latest.weight - earliest.weight).toFixed(2)
      },
      min: { bmi: Math.min(...bmis), weight: Math.min(...weights) },
      max: { bmi: Math.max(...bmis), weight: Math.max(...weights) },
      totalRecords: records.length,
      // Category distribution
      categoryDistribution: records.reduce((acc, r) => {
        acc[r.bmiCategory] = (acc[r.bmiCategory] || 0) + 1;
        return acc;
      }, {})
    };

    // Generate smart insights
    analytics.insights = generateInsights(analytics);

    res.json({ analytics });
  } catch (err) {
    next(err);
  }
};

// ── Generate AI-like insights ─────────────────────────────────
const generateInsights = (analytics) => {
  const insights = [];
  const { change, current, average } = analytics;

  if (change.bmi > 1) {
    insights.push({ type: 'warning', message: '📈 Your BMI has increased significantly. Consider reviewing your diet.' });
  } else if (change.bmi < -1) {
    insights.push({ type: 'success', message: '📉 Great progress! Your BMI has decreased.' });
  } else {
    insights.push({ type: 'info', message: '↔️ Your BMI has been relatively stable.' });
  }

  if (change.weight > 5) {
    insights.push({ type: 'warning', message: `⚖️ You've gained ${change.weight.toFixed(1)} kg in this period.` });
  } else if (change.weight < -5) {
    insights.push({ type: 'success', message: `✅ You've lost ${Math.abs(change.weight).toFixed(1)} kg. Keep it up!` });
  }

  if (current.category === 'Obese') {
    insights.push({ type: 'danger', message: '🚨 BMI in Obese range. Please consult a healthcare professional.' });
  } else if (current.category === 'Normal') {
    insights.push({ type: 'success', message: '🎉 Your BMI is in the healthy range!' });
  }

  return insights;
};

// ── Notification helper ───────────────────────────────────────
const getNotification = (category, bmi) => {
  const map = {
    'Underweight': { message: `⚠️ BMI ${bmi} — You are underweight. Increase caloric intake.`, type: 'warning' },
    'Normal': { message: `✅ BMI ${bmi} — Great! You are in the healthy range.`, type: 'success' },
    'Overweight': { message: `⚠️ BMI ${bmi} — You are overweight. Adjust your diet and exercise.`, type: 'warning' },
    'Obese': { message: `🚨 BMI ${bmi} — Obese range detected. Please consult a doctor.`, type: 'danger' }
  };
  return map[category] || { message: `BMI logged: ${bmi}`, type: 'info' };
};

module.exports = { createRecord, getRecords, getRecord, updateRecord, deleteRecord, getAnalytics };
