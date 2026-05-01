const express = require('express');
const router = express.Router();
const { createRecord, getRecords, getRecord, updateRecord, deleteRecord, getAnalytics } = require('../controllers/healthController');
const { protect } = require('../middleware/auth');
const { validate, healthRecordSchema } = require('../middleware/validate');

router.post('/', protect, validate(healthRecordSchema), createRecord);
router.get('/', protect, getRecords);
router.get('/analytics', protect, getAnalytics);
router.get('/:id', protect, getRecord);
router.put('/:id', protect, updateRecord);
router.delete('/:id', protect, deleteRecord);

module.exports = router;
