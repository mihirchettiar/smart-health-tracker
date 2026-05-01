// AI Routes
const express = require('express');
const router = express.Router();
const { generateMealPlan, getMealHistory } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

router.post('/meal-plan', protect, generateMealPlan);
router.get('/meal-history', protect, getMealHistory);

module.exports = router;
