const express = require('express');
const router = express.Router();
const { getSavedSchemes, saveScheme, removeSavedScheme } = require('../controllers/savedController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', getSavedSchemes);
router.post('/:schemeId', saveScheme);
router.delete('/:schemeId', removeSavedScheme);

module.exports = router;
