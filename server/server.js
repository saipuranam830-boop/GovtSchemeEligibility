require('dotenv').config();
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB, getStatus } = require('./config/db');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const schemeRoutes = require('./routes/schemeRoutes');
const eligibilityRoutes = require('./routes/eligibilityRoutes');
const aiRoutes = require('./routes/aiRoutes');
const documentRoutes = require('./routes/documentRoutes');
const savedRoutes = require('./routes/savedRoutes');
const deadlineRoutes = require('./routes/deadlineRoutes');
const adminRoutes = require('./routes/adminRoutes');
const pipelineRoutes = require('./routes/pipelineRoutes');
const digilockerRoutes = require('./routes/digilockerRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to Database & initialize store
connectDB();

// Middlewares
app.use(cors({
  origin: (origin, callback) => callback(null, true),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Static uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health Route
app.get('/api/health', (req, res) => {
  const dbStatus = getStatus();
  res.json({
    status: 'OK',
    service: 'GovtSchemeEligibility - Government Welfare Scheme Eligibility Assistant',
    version: '1.0.0',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/schemes', schemeRoutes);
app.use('/api/eligibility', eligibilityRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/saved', savedRoutes);
app.use('/api/deadlines', deadlineRoutes);
app.use('/api/digilocker', digilockerRoutes);
app.use('/api/admin/pipeline', pipelineRoutes);
app.use('/api/admin', adminRoutes);

// Serve static React frontend build & catch-all index.html route
const clientDistPath = path.join(__dirname, '../client/dist');
app.use(express.static(clientDistPath));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  const indexPath = path.join(clientDistPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  res.status(404).send('GovtSchemeEligibility - Client build not found. Please run "npm run build" in client directory.');
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Unhandled Error]', err.stack || err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n======================================================`);
  console.log(`🇮🇳 GovtSchemeEligibility Server running on http://localhost:${PORT}`);
  console.log(`   Mode: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Health Check: http://localhost:${PORT}/api/health`);
  console.log(`======================================================\n`);
});
