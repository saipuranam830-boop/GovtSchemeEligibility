const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  mobile: {
    type: String,
    trim: true,
    default: '',
  },
  password: {
    type: String,
    minlength: 6,
    select: false,
  },
  googleId: {
    type: String,
    default: '',
  },
  avatar: {
    type: String,
    default: '',
  },
  authProvider: {
    type: String,
    enum: ['local', 'google'],
    default: 'local',
  },
  role: {
    type: String,
    enum: ['citizen', 'admin'],
    default: 'citizen',
  },
  language: {
    type: String,
    enum: ['en', 'te', 'hi'],
    default: 'en',
  },
  // Citizen Demographic Profile Fields
  profile: {
    age: { type: Number, default: null },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''], default: '' },
    state: { type: String, default: '' },
    district: { type: String, default: '' },
    mandal: { type: String, default: '' },
    village: { type: String, default: '' },
    occupation: { type: String, default: '' },
    annualIncome: { type: Number, default: null },
    landAcres: { type: Number, default: 0 },
    category: {
      type: String,
      default: '',
    },
    isStudent: { type: Boolean, default: false },
    isDifferentlyAbled: { type: Boolean, default: false },
    isSeniorCitizen: { type: Boolean, default: false },
    isWidow: { type: Boolean, default: false },
    hasWhiteRationCard: { type: Boolean, default: false },
    completionPercentage: { type: Number, default: 20 },
    verifiedSources: {
      fullName: { type: String, default: '' },
      age: { type: String, default: '' },
      gender: { type: String, default: '' },
      state: { type: String, default: '' },
      district: { type: String, default: '' },
      mandal: { type: String, default: '' },
      village: { type: String, default: '' },
      annualIncome: { type: String, default: '' },
      category: { type: String, default: '' },
      landAcres: { type: String, default: '' },
      occupation: { type: String, default: '' },
      course: { type: String, default: '' },
      disability: { type: String, default: '' },
    },
    certificateNumbers: {
      aadhaarMasked: { type: String, default: '' },
      aadhaarFull: { type: String, default: '' },
      incomeCertNo: { type: String, default: '' },
      casteCertNo: { type: String, default: '' },
      landPassbookNo: { type: String, default: '' },
      residenceCertNo: { type: String, default: '' },
      educationCertNo: { type: String, default: '' },
    },
  },
  // Official DigiLocker Verification Integration
  digilocker: {
    status: {
      type: String,
      enum: ['Not Connected', 'Verification Pending', 'Verified', 'Verification Failed'],
      default: 'Not Connected',
    },
    isConnected: {
      type: Boolean,
      default: false,
    },
    digilockerId: {
      type: String,
      default: '',
    },
    name: {
      type: String,
      default: '',
    },
    dob: {
      type: String,
      default: '',
    },
    gender: {
      type: String,
      default: '',
    },
    connectedAt: {
      type: Date,
      default: null,
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    accessToken: {
      type: String,
      default: '',
      select: false,
    },
    refreshToken: {
      type: String,
      default: '',
      select: false,
    },
    tokenExpiresAt: {
      type: Date,
      default: null,
    },
    verifiedDocuments: [
      {
        docType: { type: String, required: true },
        docName: { type: String, required: true },
        docUri: { type: String, default: '' },
        issuer: { type: String, default: '' },
        issuerId: { type: String, default: '' },
        status: {
          type: String,
          enum: ['Not Connected', 'Verification Pending', 'Verified', 'Verification Failed'],
          default: 'Verified',
        },
        verificationDate: { type: Date, default: Date.now },
        certNo: { type: String, default: '' },
        maskedNumber: { type: String, default: '' },
        metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
      },
    ],
  },
  notificationsEnabled: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Encrypt password using bcrypt
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Match password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
