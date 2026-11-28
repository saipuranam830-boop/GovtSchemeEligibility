const express = require('express');
const router = express.Router();
const { getStats, getUsers, seedDatabase } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin'));

router.get('/stats', getStats);
router.get('/users', getUsers);
router.post('/seed', seedDatabase);

module.exports = router;
