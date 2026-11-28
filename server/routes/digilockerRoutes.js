const express = require('express');
const router = express.Router();
const {
  getAuthUrl,
  handleCallback,
  getStatus,
  getDocuments,
  pullDocument,
  refreshVerification,
  disconnect,
} = require('../controllers/digilockerController');
const { protect } = require('../middleware/auth');

// Public OAuth callback from DigiLocker identity provider
router.get('/callback', handleCallback);

// Protected Citizen Routes
router.get('/auth-url', protect, getAuthUrl);
router.get('/status', protect, getStatus);
router.get('/documents', protect, getDocuments);
router.post('/pull-document', protect, pullDocument);
router.post('/refresh', protect, refreshVerification);
router.post('/disconnect', protect, disconnect);

module.exports = router;

