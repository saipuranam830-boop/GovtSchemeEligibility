const express = require('express');
const router = express.Router();
const {
  runLiveScan,
  getMonitoredSources,
  addSource,
  updateSource,
  getPendingReviews,
  getUpdateHistory,
  approveScheme,
  rejectScheme,
  editPendingScheme,
  getPipelineStats,
} = require('../controllers/pipelineController');
const { protect, authorize } = require('../middleware/auth');

// All pipeline routes are protected and restricted to administrators
router.use(protect);
router.use(authorize('admin'));

router.post('/check-now', runLiveScan);
router.get('/sources', getMonitoredSources);
router.post('/sources', addSource);
router.put('/sources/:id', updateSource);
router.get('/pending', getPendingReviews);
router.get('/history', getUpdateHistory);
router.post('/approve/:id', approveScheme);
router.post('/reject/:id', rejectScheme);
router.put('/edit/:id', editPendingScheme);
router.get('/stats', getPipelineStats);

module.exports = router;
