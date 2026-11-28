const express = require('express');
const router = express.Router();
const {
  getSchemes,
  getUpcomingSchemes,
  getNewSchemes,
  getEligibleSchemes,
  getSchemeById,
  createScheme,
  updateScheme,
  deleteScheme,
} = require('../controllers/schemeController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getSchemes);
router.get('/upcoming', getUpcomingSchemes);
router.get('/new', getNewSchemes);
router.get('/eligible', protect, getEligibleSchemes);
router.get('/:id', getSchemeById);
router.post('/', protect, authorize('admin'), createScheme);
router.put('/:id', protect, authorize('admin'), updateScheme);
router.delete('/:id', protect, authorize('admin'), deleteScheme);

module.exports = router;
