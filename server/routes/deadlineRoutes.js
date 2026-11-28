const express = require('express');
const router = express.Router();
const { getDeadlines, toggleNotifications } = require('../controllers/deadlineController');
const { protect, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, getDeadlines);
router.post('/notifications', protect, toggleNotifications);

module.exports = router;
