const mongoose = require('mongoose');
const dns = require('dns');
const memoryStore = require('./memoryStore');
const { initialSchemes, initialKnowledgeChunks } = require('../data/seedData');

// Ensure reliable DNS resolution for MongoDB Atlas SRV connection strings on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  console.warn('[DNS] Could not set custom DNS servers:', e.message);
}

let isMongoConnected = false;

const defaultSeedUsers = [
  {
    fullName: 'Kishan Rao (Farmer)',
    email: 'farmer@schemesaathi.in',
    mobile: '9848012345',
    password: 'password123',
    role: 'citizen',
    language: 'en',
    profile: {
      age: 44,
      gender: 'Male',
      state: 'Telangana',
      district: 'Siddipet',
      mandal: 'Gajwel',
      village: 'Pragnapur',
      occupation: 'Farmer',
      annualIncome: 90000,
      landAcres: 2.0,
      category: 'OBC',
      hasWhiteRationCard: true,
      completionPercentage: 95,
    },
  },
  {
    fullName: 'Ananya Sharma (Student)',
    email: 'student@schemesaathi.in',
    mobile: '9876543210',
    password: 'password123',
    role: 'citizen',
    language: 'en',
    profile: {
      age: 20,
      gender: 'Female',
      state: 'Telangana',
      district: 'Hyderabad',
      occupation: 'Student',
      annualIncome: 180000,
      category: 'SC',
      isStudent: true,
      completionPercentage: 90,
    },
  },
  {
    fullName: 'Ramachandraiah (Senior Citizen)',
    email: 'senior.demo@schemesaathi.gov.in',
    mobile: '9440112233',
    password: 'password123',
    role: 'citizen',
    language: 'te',
    profile: {
      age: 67,
      gender: 'Male',
      state: 'Telangana',
      district: 'Warangal',
      mandal: 'Hanamkonda',
      village: 'Kazipet',
      occupation: 'Retired / Senior',
      annualIncome: 80000,
      landAcres: 0,
      category: 'General',
      isSeniorCitizen: true,
      hasWhiteRationCard: true,
      completionPercentage: 85,
    },
  },
  {
    fullName: 'Lakshmi Devi (Woman Entrepreneur)',
    email: 'lakshmi.demo@schemesaathi.gov.in',
    mobile: '9123456780',
    password: 'password123',
    role: 'citizen',
    language: 'hi',
    profile: {
      age: 36,
      gender: 'Female',
      state: 'Telangana',
      district: 'Medchal',
      mandal: 'Kukatpally',
      village: 'Pragathi Nagar',
      occupation: 'Self-Employed / Business',
      annualIncome: 150000,
      landAcres: 0,
      category: 'OBC',
      hasWhiteRationCard: true,
      completionPercentage: 90,
    },
  },
  {
    fullName: 'Dr. Suresh Kumar (Admin)',
    email: 'admin@schemesaathi.in',
    mobile: '9000000000',
    password: 'adminpassword',
    role: 'admin',
    language: 'en',
    profile: {
      occupation: 'Government Administrator',
      state: 'All India',
      completionPercentage: 100,
    },
  },
];

const connectDB = async () => {
  const primaryUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/schemesaathi';
  const localUri = 'mongodb://127.0.0.1:27017/schemesaathi';

  const Scheme = require('../models/Scheme');
  const RAGChunk = require('../models/RAGChunk');
  const User = require('../models/User');

  const seedCollections = async (conn) => {
    for (const u of defaultSeedUsers) {
      const exists = await User.findOne({ email: u.email });
      if (!exists) {
        await User.create(u);
      }
    }

    const count = await Scheme.countDocuments();
    if (count === 0) {
      console.log('[MongoDB] Seeding initial official government welfare schemes...');
      await Scheme.insertMany(initialSchemes);
      await RAGChunk.insertMany(initialKnowledgeChunks);
      console.log(`[MongoDB] Successfully seeded ${initialSchemes.length} schemes and ${initialKnowledgeChunks.length} RAG knowledge chunks.`);
    }
  };

  mongoose.set('strictQuery', false);

  // Try Primary URI first
  try {
    const conn = await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });
    isMongoConnected = true;
    console.log(`[MongoDB] Connected successfully to Primary URI: ${conn.connection.host}/${conn.connection.name}`);
    await seedCollections(conn);
    return;
  } catch (primaryErr) {
    console.warn(`[MongoDB Warning] Could not connect to primary URI (${primaryErr.message}).`);
  }

  // If primary was remote and failed, try Local MongoDB
  if (primaryUri !== localUri) {
    try {
      console.log('[MongoDB] Attempting connection to Local MongoDB (127.0.0.1:27017)...');
      const localConn = await mongoose.connect(localUri, {
        serverSelectionTimeoutMS: 3000,
        connectTimeoutMS: 3000,
      });
      isMongoConnected = true;
      console.log(`[MongoDB] Connected successfully to Local MongoDB: ${localConn.connection.host}/${localConn.connection.name}`);
      await seedCollections(localConn);
      return;
    } catch (localErr) {
      console.warn(`[MongoDB Warning] Local MongoDB also unavailable (${localErr.message}).`);
    }
  }

  // Fallback to In-Memory store
  isMongoConnected = false;
  console.log('[System] Activating resilient in-memory database store with official seeded welfare schemes and users.');
  memoryStore.init(initialSchemes, initialKnowledgeChunks, defaultSeedUsers);
};

const getStatus = () => ({
  isMongoConnected,
  mode: isMongoConnected ? 'MongoDB Live' : 'In-Memory Resilient Store',
});

module.exports = { connectDB, getStatus, defaultSeedUsers, isMongoConnected: () => isMongoConnected };
