const express = require('express');
const router = express.Router();
const { generateReport } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.get('/pdf', protect, generateReport);

module.exports = router;
