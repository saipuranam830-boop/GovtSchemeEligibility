const mongoose = require('mongoose');

const schemeSourceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  url: {
    type: String,
    required: true,
    trim: true,
  },
  sourceType: {
    type: String,
    enum: ['portal', 'api', 'pdf', 'rss', 'circular'],
    default: 'portal',
  },
  department: {
    type: String,
    default: 'Government Department',
  },
  level: {
    type: String,
    enum: ['Central', 'State'],
    default: 'Central',
  },
  state: {
    type: String,
    default: 'All India',
  },
  active: {
    type: Boolean,
    default: true,
  },
  checkIntervalHours: {
    type: Number,
    default: 24,
  },
  lastChecked: {
    type: Date,
    default: null,
  },
  lastSuccessfulCheck: {
    type: Date,
    default: null,
  },
  lastStatus: {
    type: String,
    enum: ['OK', 'ERROR', 'PENDING'],
    default: 'OK',
  },
  schemesDiscovered: {
    type: Number,
    default: 0,
  },
  description: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('SchemeSource', schemeSourceSchema);
