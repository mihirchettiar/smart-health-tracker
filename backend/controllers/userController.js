// ============================================================
// User Controller - Profile CRUD + Notifications
// ============================================================
const User = require('../models/User');
const HealthRecord = require('../models/HealthRecord');

// ── Get profile ───────────────────────────────────────────────
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ user });
  } catch (err) {
    next(err);
  }
};

// ── Update profile ────────────────────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'age', 'gender', 'height', 'weight',
      'activityLevel', 'goal', 'dietaryPreference', 'theme'];

    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    // Auto-create a health record if weight/height changed
    if ((updates.weight || updates.height) && user.weight && user.height) {
      const bmi = HealthRecord.calculateBMI(user.weight, user.height);
      const bmiCategory = HealthRecord.getBMICategory(bmi);
      await HealthRecord.create({
        user: user._id,
        weight: user.weight,
        height: user.height,
        bmi,
        bmiCategory,
        notes: 'Auto-recorded from profile update'
      });

      // Generate notification based on BMI
      const notification = getBMINotification(bmiCategory, bmi);
      await User.findByIdAndUpdate(user._id, {
        $push: {
          notifications: {
            $each: [notification],
            $slice: -20 // Keep last 20 notifications
          }
        }
      });
    }

    res.json({ message: 'Profile updated successfully', user });
  } catch (err) {
    next(err);
  }
};

// ── Get notifications ─────────────────────────────────────────
const getNotifications = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('notifications');
    const notifications = user.notifications.sort((a, b) => b.createdAt - a.createdAt);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
};

// ── Mark notification as read ─────────────────────────────────
const markNotificationRead = async (req, res, next) => {
  try {
    await User.updateOne(
      { _id: req.user._id, 'notifications._id': req.params.id },
      { $set: { 'notifications.$.read': true } }
    );
    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
};

// ── Mark all notifications read ───────────────────────────────
const markAllNotificationsRead = async (req, res, next) => {
  try {
    await User.updateOne(
      { _id: req.user._id },
      { $set: { 'notifications.$[].read': true } }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
};

// ── Helper: Generate notification based on BMI ────────────────
const getBMINotification = (category, bmi) => {
  const messages = {
    'Underweight': {
      message: `⚠️ Your BMI is ${bmi} (Underweight). Consider consulting a nutritionist.`,
      type: 'warning'
    },
    'Normal': {
      message: `✅ Great! Your BMI is ${bmi} (Normal). Keep up the healthy lifestyle!`,
      type: 'success'
    },
    'Overweight': {
      message: `⚠️ Your BMI is ${bmi} (Overweight). Consider adjusting your diet and exercise.`,
      type: 'warning'
    },
    'Obese': {
      message: `🚨 Your BMI is ${bmi} (Obese). Please consult a healthcare professional.`,
      type: 'danger'
    }
  };
  return messages[category] || { message: `BMI recorded: ${bmi}`, type: 'info' };
};

module.exports = {
  getProfile,
  updateProfile,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
};
