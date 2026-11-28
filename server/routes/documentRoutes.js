const express = require('express');
const router = express.Router();
const { uploadDocument, getDocuments, verifyDocument, deleteDocument, confirmAutofill } = require('../controllers/documentController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.post('/upload', upload.single('document'), uploadDocument);
router.post('/confirm-autofill', confirmAutofill);
router.get('/', getDocuments);
router.post('/verify', verifyDocument);
router.delete('/:id', deleteDocument);

module.exports = router;
