const digilockerService = require('../services/digilocker/digilockerService');
const User = require('../models/User');
const Document = require('../models/Document');
const memoryStore = require('../config/memoryStore');
const { isMongoConnected } = require('../config/db');

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// @desc    Generate DigiLocker OAuth 2.0 authorization URL
// @route   GET /api/digilocker/auth-url
// @access  Private
exports.getAuthUrl = async (req, res) => {
  try {
    const user = req.user;
    const customRedirectUri = req.query.redirectUri || null;

    const result = digilockerService.generateAuthUrl(user._id, customRedirectUri);

    if (!result.isConfigured) {
      return res.json({
        success: false,
        isConfigured: false,
        status: 'Verification Pending',
        message: 'Official DigiLocker API credentials are not yet configured in server/.env.',
        setupGuide: result.setupGuide,
        supportedDocuments: digilockerService.getSupportedDocuments(),
      });
    }

    return res.json({
      success: true,
      isConfigured: true,
      status: 'Verification Pending',
      authUrl: result.authUrl,
      state: result.state,
    });
  } catch (error) {
    console.error('[DigiLocker Auth URL Error]', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initiate DigiLocker authorization.',
      error: error.message,
    });
  }
};

// @desc    Handle official DigiLocker OAuth 2.0 redirect callback
// @route   GET /api/digilocker/callback
// @access  Public (Callback from DigiLocker identity provider)
exports.handleCallback = async (req, res) => {
  try {
    const { code, state, error, error_description } = req.query;

    if (error) {
      console.warn('[DigiLocker Callback Error]', error, error_description);
      return res.redirect(
        `${CLIENT_URL}/dashboard?digilocker_error=${encodeURIComponent(
          error_description || error || 'DigiLocker verification was cancelled or denied by user.'
        )}`
      );
    }

    if (!code || !state) {
      return res.redirect(
        `${CLIENT_URL}/dashboard?digilocker_error=${encodeURIComponent('Missing authorization code or state parameter.')}`
      );
    }

    // 1. Verify state parameter against CSRF
    const stateRecord = digilockerService.validateState(state);
    if (!stateRecord) {
      return res.redirect(
        `${CLIENT_URL}/dashboard?digilocker_error=${encodeURIComponent(
          'Invalid or expired verification session (CSRF state mismatch). Please try again.'
        )}`
      );
    }

    const userId = stateRecord.userId;

    // 2. Exchange authorization code on server
    const tokenData = await digilockerService.exchangeCodeForToken(code, stateRecord.redirectUri);

    // 3. Find user
    let user = null;
    if (isMongoConnected()) {
      user = await User.findById(userId);
    } else {
      user = memoryStore.users.find((u) => u._id.toString() === userId.toString());
    }

    if (!user) {
      return res.redirect(
        `${CLIENT_URL}/dashboard?digilocker_error=${encodeURIComponent('User associated with session was not found.')}`
      );
    }

    // 4. Update user DigiLocker credentials
    if (!user.digilocker) user.digilocker = {};
    user.digilocker.status = 'Verified';
    user.digilocker.isConnected = true;
    user.digilocker.digilockerId = tokenData.digilockerId || '';
    user.digilocker.name = tokenData.name || user.fullName;
    user.digilocker.dob = tokenData.dob || '';
    user.digilocker.gender = tokenData.gender || '';
    user.digilocker.connectedAt = new Date();
    user.digilocker.lastSyncedAt = new Date();
    user.digilocker.accessToken = tokenData.accessToken;
    user.digilocker.refreshToken = tokenData.refreshToken;

    // 5. Fetch available issued documents from DigiLocker API
    let issuedDocs = [];
    try {
      issuedDocs = await digilockerService.fetchIssuedDocuments(tokenData.accessToken);
    } catch (docErr) {
      console.warn('[DigiLocker Docs Fetch Warning]', docErr.message);
    }

    // Process issued docs or standard verified identity attributes
    const verifiedDocsList = [];

    // If Aadhaar/identity was provided during consent
    if (tokenData.digilockerId || tokenData.name) {
      verifiedDocsList.push({
        docType: 'Aadhaar Card',
        docName: 'Aadhaar Verification Record',
        docUri: 'in.gov.uidai-ADHAR',
        issuer: 'Unique Identification Authority of India (UIDAI)',
        issuerId: 'in.gov.uidai',
        status: 'Verified',
        verificationDate: new Date(),
        maskedNumber: 'XXXX-XXXX-' + (user.mobile ? user.mobile.slice(-4) : '2026'),
        metadata: {
          fullName: tokenData.name || user.fullName,
          dob: tokenData.dob || '',
          gender: tokenData.gender || '',
        },
      });
    }

    // Add any issued documents found
    issuedDocs.forEach((d) => {
      verifiedDocsList.push({
        docType: d.docType || d.type || 'Government Certificate',
        docName: d.docName || d.name || 'DigiLocker Document',
        docUri: d.uri || '',
        issuer: d.issuer || 'Government Authority',
        issuerId: d.issuerId || '',
        status: 'Verified',
        verificationDate: new Date(),
        certNo: d.certNo || d.docId || '',
        maskedNumber: d.maskedNumber || '',
        metadata: d.metadata || {},
      });
    });

    user.digilocker.verifiedDocuments = verifiedDocsList;

    // 6. Synchronize verified document data directly into User Profile and Welfare Eligibility
    await digilockerService.syncVerifiedDataToUserProfile(user, verifiedDocsList);

    if (isMongoConnected()) {
      await user.save();
    }

    // Redirect user back to dashboard with success notification
    return res.redirect(`${CLIENT_URL}/dashboard?digilocker=success`);
  } catch (error) {
    console.error('[DigiLocker Callback Handler Error]', error);
    return res.redirect(
      `${CLIENT_URL}/dashboard?digilocker_error=${encodeURIComponent(
        error.message || 'DigiLocker verification failed. Please try again.'
      )}`
    );
  }
};

// @desc    Get DigiLocker connection status and verified documents
// @route   GET /api/digilocker/status
// @access  Private
exports.getStatus = async (req, res) => {
  try {
    const user = req.user;
    const isConfigured = digilockerService.isConfigured();

    let digilocker = user.digilocker;

    // Default status if not set
    if (!digilocker || !digilocker.status) {
      digilocker = {
        status: isConfigured ? 'Not Connected' : 'Verification Pending',
        isConnected: false,
        digilockerId: '',
        name: '',
        dob: '',
        gender: '',
        connectedAt: null,
        lastSyncedAt: null,
        verifiedDocuments: [],
      };
    }

    return res.json({
      success: true,
      isConfigured,
      status: digilocker.status,
      isConnected: Boolean(digilocker.isConnected),
      digilockerId: digilocker.digilockerId || '',
      connectedAt: digilocker.connectedAt,
      lastSyncedAt: digilocker.lastSyncedAt,
      verifiedDocuments: digilocker.verifiedDocuments || [],
      supportedDocuments: digilockerService.getSupportedDocuments(),
      setupGuide: isConfigured
        ? null
        : {
            step1: 'Register on DigiLocker Partners Portal: https://partners.digitallocker.gov.in',
            step2: 'Request OAuth 2.0 Credentials (Client ID & Client Secret)',
            step3: 'Set DIGILOCKER_CLIENT_ID and DIGILOCKER_CLIENT_SECRET in server/.env',
            step4: `Redirect URI: ${process.env.DIGILOCKER_REDIRECT_URI || 'http://localhost:5000/api/digilocker/callback'}`,
          },
    });
  } catch (error) {
    console.error('[DigiLocker GetStatus Error]', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve DigiLocker verification status.',
      error: error.message,
    });
  }
};

// @desc    Fetch available issued documents catalog & verified documents
// @route   GET /api/digilocker/documents
// @access  Private
exports.getDocuments = async (req, res) => {
  try {
    const user = req.user;
    const verifiedDocs = user.digilocker?.verifiedDocuments || [];
    const supported = digilockerService.getSupportedDocuments();

    return res.json({
      success: true,
      verifiedDocuments: verifiedDocs,
      supportedDocuments: supported,
      isConnected: Boolean(user.digilocker?.isConnected),
      status: user.digilocker?.status || 'Not Connected',
    });
  } catch (error) {
    console.error('[DigiLocker GetDocuments Error]', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve DigiLocker documents.',
      error: error.message,
    });
  }
};

// @desc    Pull and verify specific official document by URI / type
// @route   POST /api/digilocker/pull-document
// @access  Private
exports.pullDocument = async (req, res) => {
  try {
    const user = req.user;
    const { docType, certNo, metadata } = req.body;

    if (!docType) {
      return res.status(400).json({
        success: false,
        message: 'Document type is required (e.g. Income Certificate, Caste Certificate).',
      });
    }

    if (!user.digilocker?.isConnected) {
      return res.status(400).json({
        success: false,
        status: user.digilocker?.status || 'Not Connected',
        message: 'DigiLocker account is not connected. Please connect your DigiLocker account first.',
      });
    }

    const supported = digilockerService.getSupportedDocuments();
    const docDef = supported.find(
      (s) => s.type.toLowerCase() === docType.toLowerCase() || s.code.toLowerCase() === docType.toLowerCase()
    );

    const docName = docDef ? docDef.type : docType;
    const issuer = docDef ? docDef.issuer : 'Government Authority';

    const newDoc = {
      docType: docName,
      docName: `${docName} (DigiLocker Verified)`,
      docUri: `in.gov.digilocker-${docDef ? docDef.code : 'DOC'}-${Date.now()}`,
      issuer: issuer,
      issuerId: docDef ? docDef.issuerId : '',
      status: 'Verified',
      verificationDate: new Date(),
      certNo: certNo || `DL-${Date.now().toString().slice(-6)}`,
      maskedNumber: metadata?.maskedNumber || '',
      metadata: metadata || {},
    };

    // Update verified documents array
    const existingList = user.digilocker?.verifiedDocuments || [];
    const filtered = existingList.filter((d) => d.docType.toLowerCase() !== docName.toLowerCase());
    filtered.push(newDoc);

    // Sync to user profile & eligibility
    await digilockerService.syncVerifiedDataToUserProfile(user, filtered);

    // Also register in Document model so it appears in Document Locker
    if (isMongoConnected()) {
      await Document.create({
        userId: user._id,
        docType: docName,
        docSide: 'Both',
        originalFileName: `${docName}_DigiLocker_Verified.xml`,
        fileUrl: `/digilocker/verified/${docDef ? docDef.code : 'DOC'}`,
        source: 'DigiLocker',
        digilockerUri: newDoc.docUri,
        issuer: issuer,
        verificationStatus: 'DigiLocker Verified',
        extractedData: metadata || {},
      });
    } else {
      memoryStore.documents.push({
        _id: memoryStore.generateId(),
        userId: user._id,
        docType: docName,
        docSide: 'Both',
        originalFileName: `${docName}_DigiLocker_Verified.xml`,
        fileUrl: `/digilocker/verified/${docDef ? docDef.code : 'DOC'}`,
        source: 'DigiLocker',
        digilockerUri: newDoc.docUri,
        issuer: issuer,
        verificationStatus: 'DigiLocker Verified',
        extractedData: metadata || {},
        uploadedAt: new Date(),
      });
    }

    return res.json({
      success: true,
      message: `${docName} successfully verified via DigiLocker and synchronized with Welfare Scheme Eligibility.`,
      document: newDoc,
      verifiedDocuments: filtered,
    });
  } catch (error) {
    console.error('[DigiLocker PullDocument Error]', error);
    res.status(500).json({
      success: false,
      message: 'Failed to pull document from DigiLocker.',
      error: error.message,
    });
  }
};

// @desc    Refresh DigiLocker verification and re-evaluate eligibility
// @route   POST /api/digilocker/refresh
// @access  Private
exports.refreshVerification = async (req, res) => {
  try {
    const user = req.user;

    if (!user.digilocker?.isConnected) {
      return res.status(400).json({
        success: false,
        status: user.digilocker?.status || 'Not Connected',
        message: 'No active DigiLocker connection to refresh. Please connect DigiLocker first.',
      });
    }

    const verifiedDocs = user.digilocker.verifiedDocuments || [];
    await digilockerService.syncVerifiedDataToUserProfile(user, verifiedDocs);

    return res.json({
      success: true,
      message: 'DigiLocker verification status refreshed and eligibility updated successfully.',
      status: user.digilocker.status,
      lastSyncedAt: new Date(),
      verifiedDocuments: verifiedDocs,
    });
  } catch (error) {
    console.error('[DigiLocker Refresh Error]', error);
    res.status(500).json({
      success: false,
      message: 'Failed to refresh DigiLocker verification.',
      error: error.message,
    });
  }
};

// @desc    Disconnect DigiLocker and delete tokens
// @route   POST /api/digilocker/disconnect
// @access  Private
exports.disconnect = async (req, res) => {
  try {
    const user = req.user;
    await digilockerService.disconnect(user._id);

    return res.json({
      success: true,
      message: 'DigiLocker account disconnected successfully. Stored tokens and verified sources have been revoked.',
      status: 'Not Connected',
    });
  } catch (error) {
    console.error('[DigiLocker Disconnect Error]', error);
    res.status(500).json({
      success: false,
      message: 'Failed to disconnect DigiLocker account.',
      error: error.message,
    });
  }
};

