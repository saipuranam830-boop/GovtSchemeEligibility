const mongoose = require('mongoose');

const schemeUpdateSchema = new mongoose.Schema({
  schemeId: {
    type: String,
    required: true,
  },
  schemeName: {
    type: String,
    required: true,
  },
  updateType: {
    type: String,
    enum: ['NEW_SCHEME', 'ELIGIBILITY_CHANGE', 'BENEFIT_CHANGE', 'DEADLINE_EXTENSION', 'STATUS_CHANGE', 'CLOSURE'],
    default: 'NEW_SCHEME',
  },
  previousVersion: {
    type: Number,
    default: 0,
  },
  newVersion: {
    type: Number,
    default: 1,
  },
  sourceName: {
    type: String,
    default: 'Official Government Portal',
  },
  sourceUrl: {
    type: String,
    required: true,
  },
  sourceDocument: {
    type: String,
    default: '',
  },
  extractedSchemeData: {
    type: Object,
    required: true,
  },
  changes: [{
    field: { type: String },
    oldValue: { type: mongoose.Schema.Types.Mixed },
    newValue: { type: mongoose.Schema.Types.Mixed },
    description: { type: String },
  }],
  changeSummary: {
    type: String,
    default: '',
  },
  aiConfidence: {
    type: String,
    enum: ['High', 'Medium', 'Low'],
    default: 'High',
  },
  status: {
    type: String,
    enum: ['PENDING_REVIEW', 'APPROVED', 'REJECTED', 'NEEDS_CLARIFICATION'],
    default: 'PENDING_REVIEW',
  },
  reviewedBy: {
    type: String,
    default: null,
  },
  reviewedAt: {
    type: Date,
    default: null,
  },
  adminNotes: {
    type: String,
    default: '',
  },
  detectedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('SchemeUpdate', schemeUpdateSchema);
