const mongoose = require('mongoose');

const savedSchemeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  schemeId: {
    type: String,
    required: true,
  },
  notes: {
    type: String,
    default: '',
  },
  applicationStatus: {
    type: String,
    enum: ['Not Started', 'Documents Prepared', 'Applied Online', 'Under Review', 'Sanctioned', 'Rejected'],
    default: 'Not Started',
  },
  referenceNumber: {
    type: String,
    default: '',
  },
  savedAt: {
    type: Date,
    default: Date.now,
  },
});

savedSchemeSchema.index({ userId: 1, schemeId: 1 }, { unique: true });

module.exports = mongoose.model('SavedScheme', savedSchemeSchema);
