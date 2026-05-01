const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, getNotifications, markNotificationRead, markAllNotificationsRead } = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { validate, profileSchema } = require('../middleware/validate');

router.get('/profile', protect, getProfile);
router.put('/profile', protect, validate(profileSchema), updateProfile);
router.get('/notifications', protect, getNotifications);
router.put('/notifications/read-all', protect, markAllNotificationsRead);
router.put('/notifications/:id/read', protect, markNotificationRead);

module.exports = router;
