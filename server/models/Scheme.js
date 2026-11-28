const mongoose = require('mongoose');

const schemeSchema = new mongoose.Schema({
  schemeId: {
    type: String,
    required: true,
    unique: true,
  },
  schemeName: {
    type: String,
    required: [true, 'Scheme name is required'],
    trim: true,
  },
  description: {
    type: String,
    required: true,
  },
  government: {
    type: String,
    enum: ['Central', 'State'],
    default: 'Central',
  },
  level: {
    type: String,
    enum: ['Central', 'State'],
    default: 'Central',
  },
  department: {
    type: String,
    default: 'Government of India',
  },
  state: {
    type: String,
    default: 'All India',
  },
  category: {
    type: String,
    required: true,
  },
  benefits: {
    type: String,
    required: true,
  },
  eligibility: {
    ageMin: { type: Number, default: 0 },
    ageMax: { type: Number, default: 100 },
    gender: { type: String, default: 'All' },
    occupation: { type: String, default: 'All' },
    incomeLimit: { type: Number, default: 1000000 },
    categoryRequirement: { type: String, default: 'All' },
    landRequirement: { type: String, default: 'None' },
    summary: { type: String, default: '' },
  },
  documentsRequired: [{
    type: String,
  }],
  applicationProcess: [{
    type: String,
  }],
  applicationUrl: {
    type: String,
    default: '',
  },
  officialUrl: {
    type: String,
    default: '',
  },
  applicationStartDate: {
    type: String,
    default: '',
  },
  applicationDeadline: {
    type: String,
    default: '2026-12-31',
  },
  deadline: {
    type: String,
    default: '2026-12-31',
  },
  status: {
    type: String,
    enum: ['Active', 'Upcoming', 'Closed', 'PENDING_REVIEW', 'PUBLISHED'],
    default: 'Active',
  },
  version: {
    type: Number,
    default: 1,
  },
  previousVersion: {
    type: Number,
    default: 0,
  },
  changeSummary: {
    type: String,
    default: 'Initial official scheme publication.',
  },
  sourceUrl: {
    type: String,
    default: '',
  },
  sourceName: {
    type: String,
    default: 'Government of India',
  },
  sourceDocument: {
    type: String,
    default: '',
  },
  announcementDate: {
    type: String,
    default: () => new Date().toISOString().split('T')[0],
  },
  lastUpdated: {
    type: String,
    default: () => new Date().toISOString().split('T')[0],
  },
  keywords: [{
    type: String,
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

schemeSchema.index({ schemeName: 'text', description: 'text', keywords: 'text' });

module.exports = mongoose.model('Scheme', schemeSchema);
