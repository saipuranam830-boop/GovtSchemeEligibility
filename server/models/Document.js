const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  docType: {
    type: String,
    required: true,
  },
  docSide: {
    type: String,
    enum: ['Front', 'Back', 'Both', ''],
    default: 'Both',
  },
  originalFileName: {
    type: String,
    required: true,
  },
  source: {
    type: String,
    enum: ['Upload', 'DigiLocker'],
    default: 'Upload',
  },
  digilockerUri: {
    type: String,
    default: '',
  },
  issuer: {
    type: String,
    default: '',
  },
  fileUrl: {
    type: String,
    required: true,
  },
  fileSize: {
    type: Number,
    default: 0,
  },
  mimeType: {
    type: String,
    default: 'application/pdf',
  },
  verificationStatus: {
    type: String,
    default: 'Information Extracted',
  },
  extractedData: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  fieldMetadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  missingFields: {
    type: [String],
    default: [],
  },
  unclearFields: {
    type: [String],
    default: [],
  },
  mismatchReport: [{
    field: String,
    fieldName: String,
    profileValue: String,
    documentValue: String,
    rawProfileValue: mongoose.Schema.Types.Mixed,
    rawDocumentValue: mongoose.Schema.Types.Mixed,
    severity: { type: String, default: 'Warning' },
    message: String,
    canOverwrite: Boolean,
    suggestedValue: mongoose.Schema.Types.Mixed,
    isNameMismatch: Boolean,
    isCategoryMismatch: Boolean,
  }],
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Document', documentSchema);
