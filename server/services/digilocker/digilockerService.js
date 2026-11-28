/**
 * Official DigiLocker OAuth 2.0 & Document Verification Service
 * GovtSchemeEligibility - Government Welfare Assistant
 *
 * Implements official MeriPehchan / DigiLocker OAuth 2.0 authorization,
 * secure token exchange, issued document retrieval, and attributes synchronization
 * with GovtSchemeEligibility's deterministic Welfare Scheme Eligibility Engine.
 */

const crypto = require('crypto');
const memoryStore = require('../../config/memoryStore');
const User = require('../../models/User');
const Document = require('../../models/Document');
const { isMongoConnected } = require('../../config/db');

// Official DigiLocker API Configuration
const DIGILOCKER_AUTH_URL =
  process.env.DIGILOCKER_AUTH_URL || 'https://digilocker.meripehchan.gov.in/public/oauth2/1/authorize';
const DIGILOCKER_TOKEN_URL =
  process.env.DIGILOCKER_TOKEN_URL || 'https://digilocker.meripehchan.gov.in/public/oauth2/1/token';
const DIGILOCKER_API_BASE =
  process.env.DIGILOCKER_API_BASE_URL || 'https://digilocker.meripehchan.gov.in/public/oauth2';

// Supported Official DigiLocker Documents for Welfare Schemes
const SUPPORTED_DOCUMENTS = [
  {
    type: 'Aadhaar Card',
    code: 'ADHAR',
    aliases: ['EAADHAAR', 'UIDAI', 'ADHAR'],
    issuer: 'Unique Identification Authority of India (UIDAI)',
    issuerId: 'in.gov.uidai',
    eligibilityFields: ['fullName', 'age', 'gender', 'dob', 'state', 'district'],
    description: 'National biometric identity proving age, domicile, and citizen identity.',
  },
  {
    type: 'Income Certificate',
    code: 'INCER',
    aliases: ['INCERT', 'INCOME', 'INCER'],
    issuer: 'Department of Revenue / Meeseva / e-District',
    issuerId: 'in.gov.revenue',
    eligibilityFields: ['annualIncome', 'district', 'state'],
    description: 'Official revenue proof of annual household/family income ceiling.',
  },
  {
    type: 'Caste Certificate',
    code: 'CSTER',
    aliases: ['CASTECERT', 'COMMUNITY', 'CSTER'],
    issuer: 'Department of Social Welfare / Revenue Authority',
    issuerId: 'in.gov.welfare',
    eligibilityFields: ['category', 'subCaste'],
    description: 'Official certification for affirmative action & targeted category schemes (SC/ST/OBC/EWS).',
  },
  {
    type: 'Residence Certificate',
    code: 'DOMCR',
    aliases: ['DOMICILE', 'RESIDENCE', 'NATCITY', 'DOMCR'],
    issuer: 'Department of Revenue / District Administration',
    issuerId: 'in.gov.domicile',
    eligibilityFields: ['state', 'district', 'mandal'],
    description: 'Proof of permanent resident status and state domicile.',
  },
  {
    type: 'PAN Card',
    code: 'PANCR',
    aliases: ['PAN', 'INCOMETAX', 'PANCR'],
    issuer: 'Income Tax Department, Govt of India',
    issuerId: 'in.gov.incometax',
    eligibilityFields: ['fullName', 'dob', 'panNumber'],
    description: 'Permanent Account Number verifying citizen taxpayer identity & DOB.',
  },
  {
    type: 'Ration Card',
    code: 'RATCR',
    aliases: ['RATION', 'FSC', 'NFSA', 'RATCR'],
    issuer: 'Food & Civil Supplies Department',
    issuerId: 'in.gov.food',
    eligibilityFields: ['hasWhiteRationCard', 'familyMembers'],
    description: 'Subsidized food grain & BPL entitlement card for welfare assistance.',
  },
];

class DigiLockerService {
  /**
   * Check if live DigiLocker credentials are configured in the environment
   */
  isConfigured() {
    const clientId = process.env.DIGILOCKER_CLIENT_ID;
    const clientSecret = process.env.DIGILOCKER_CLIENT_SECRET;
    return Boolean(clientId && clientId.trim() && clientSecret && clientSecret.trim());
  }

  /**
   * Get supported document catalog
   */
  getSupportedDocuments() {
    return SUPPORTED_DOCUMENTS;
  }

  /**
   * Generate official DigiLocker OAuth 2.0 authorization URL
   */
  generateAuthUrl(userId, customRedirectUri = null) {
    const isConfigured = this.isConfigured();
    const clientId = process.env.DIGILOCKER_CLIENT_ID || '';
    const redirectUri =
      customRedirectUri ||
      process.env.DIGILOCKER_REDIRECT_URI ||
      'http://localhost:5000/api/digilocker/callback';

    // Generate cryptographically secure random state (prevents CSRF)
    const state = crypto.randomBytes(32).toString('hex');

    // Store state in memory with 15-minute expiration
    memoryStore.oauthStates.set(state, {
      userId: userId ? userId.toString() : null,
      redirectUri,
      createdAt: Date.now(),
      expiresAt: Date.now() + 15 * 60 * 1000,
    });

    if (!isConfigured) {
      return {
        success: false,
        isConfigured: false,
        status: 'Verification Pending',
        state,
        message: 'Official DigiLocker API credentials are not yet configured in server/.env.',
        setupGuide: {
          step1: 'Register on DigiLocker Partners Portal: https://partners.digitallocker.gov.in',
          step2: 'Create an application and obtain Client ID and Client Secret',
          step3: `Whitelist Redirect URI: ${redirectUri}`,
          step4: 'Add DIGILOCKER_CLIENT_ID and DIGILOCKER_CLIENT_SECRET to server/.env',
        },
      };
    }

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      state: state,
      scope: 'openid',
    });

    const authUrl = `${DIGILOCKER_AUTH_URL}?${params.toString()}`;

    return {
      success: true,
      isConfigured: true,
      authUrl,
      state,
      redirectUri,
    };
  }

  /**
   * Validate state parameter received in callback
   */
  validateState(state) {
    if (!state) return null;
    const record = memoryStore.oauthStates.get(state);
    if (!record) return null;

    // Check expiration
    if (Date.now() > record.expiresAt) {
      memoryStore.oauthStates.delete(state);
      return null;
    }

    // Delete single-use state token to prevent replay
    memoryStore.oauthStates.delete(state);
    return record;
  }

  /**
   * Exchange OAuth 2.0 authorization code for access token with DigiLocker Token endpoint
   */
  async exchangeCodeForToken(code, redirectUri) {
    if (!this.isConfigured()) {
      throw new Error('DigiLocker API credentials are not configured on the server.');
    }

    const clientId = process.env.DIGILOCKER_CLIENT_ID;
    const clientSecret = process.env.DIGILOCKER_CLIENT_SECRET;

    const bodyParams = new URLSearchParams({
      grant_type: 'authorization_code',
      code: code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri || process.env.DIGILOCKER_REDIRECT_URI || 'http://localhost:5000/api/digilocker/callback',
    });

    const response = await fetch(DIGILOCKER_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: bodyParams.toString(),
    });

    const data = await response.json();

    if (!response.ok || data.error) {
      const errorMsg = data.error_description || data.error || 'Token exchange failed';
      throw new Error(`DigiLocker API Error: ${errorMsg}`);
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
      digilockerId: data.digilockerid || data.sub || '',
      name: data.name || '',
      dob: data.dob || '',
      gender: data.gender || '',
    };
  }

  /**
   * Fetch list of issued documents available to the user from DigiLocker API
   */
  async fetchIssuedDocuments(accessToken) {
    if (!accessToken) {
      throw new Error('Access token is required to fetch DigiLocker issued documents.');
    }

    const issuedDocsUrl = `${DIGILOCKER_API_BASE}/1/issueddocuments`;

    const response = await fetch(issuedDocsUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      // If error or empty, return empty list
      return [];
    }

    const result = await response.json();
    return result.items || result.documents || [];
  }

  /**
   * Pull XML/JSON document metadata by URI
   */
  async pullDocumentByUri(docUri, accessToken) {
    if (!docUri || !accessToken) {
      throw new Error('Document URI and Access Token are required.');
    }

    const url = `${DIGILOCKER_API_BASE}/1/xml/${encodeURIComponent(docUri)}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/xml, text/xml, application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to pull document from DigiLocker (HTTP ${response.status})`);
    }

    const rawData = await response.text();
    return rawData;
  }

  /**
   * Synchronize verified DigiLocker documents into User Profile and Welfare Scheme Eligibility Engine
   */
  async syncVerifiedDataToUserProfile(user, verifiedDocuments = []) {
    if (!user) return null;

    const profile = user.profile ? (user.profile.toObject ? user.profile.toObject() : user.profile) : {};
    const verifiedSources = profile.verifiedSources || {};
    const certNumbers = profile.certificateNumbers || {};

    verifiedDocuments.forEach((doc) => {
      const docTypeLower = (doc.docType || doc.docName || '').toLowerCase();
      const meta = doc.metadata || {};

      // 1. Income Certificate -> Updates Annual Income
      if (docTypeLower.includes('income')) {
        const incomeVal = meta.annualIncome || meta.income || meta.amount;
        if (incomeVal && !isNaN(parseInt(incomeVal, 10))) {
          profile.annualIncome = parseInt(incomeVal, 10);
          verifiedSources.annualIncome = 'DigiLocker';
          if (doc.certNo) certNumbers.incomeCertNo = doc.certNo;
        }
      }

      // 2. Caste / Community Certificate -> Updates Social Category
      if (docTypeLower.includes('caste') || docTypeLower.includes('community')) {
        const categoryVal = meta.category || meta.caste || meta.community;
        if (categoryVal) {
          profile.category = String(categoryVal).toUpperCase();
          verifiedSources.category = 'DigiLocker';
          if (doc.certNo) certNumbers.casteCertNo = doc.certNo;
        }
      }

      // 3. Residence / Domicile Certificate -> Updates State & District
      if (docTypeLower.includes('residence') || docTypeLower.includes('domicile') || docTypeLower.includes('nativity')) {
        if (meta.state) {
          profile.state = meta.state;
          verifiedSources.state = 'DigiLocker';
        }
        if (meta.district) {
          profile.district = meta.district;
          verifiedSources.district = 'DigiLocker';
        }
        if (meta.mandal) {
          profile.mandal = meta.mandal;
          verifiedSources.mandal = 'DigiLocker';
        }
        if (doc.certNo) certNumbers.residenceCertNo = doc.certNo;
      }

      // 4. Aadhaar / e-Aadhaar -> Updates Age, Gender, Masked Aadhaar
      if (docTypeLower.includes('aadhaar') || docTypeLower.includes('adhar')) {
        if (meta.age && !isNaN(parseInt(meta.age, 10))) {
          profile.age = parseInt(meta.age, 10);
          verifiedSources.age = 'DigiLocker';
        } else if (meta.dob) {
          // Calculate age from DOB (YYYY-MM-DD or DD/MM/YYYY)
          const parts = meta.dob.split(/[-/]/);
          let birthYear = null;
          if (parts.length === 3) {
            if (parts[0].length === 4) birthYear = parseInt(parts[0], 10);
            else if (parts[2].length === 4) birthYear = parseInt(parts[2], 10);
          }
          if (birthYear) {
            const currentYear = new Date().getFullYear();
            profile.age = currentYear - birthYear;
            verifiedSources.age = 'DigiLocker';
          }
        }

        if (meta.gender) {
          profile.gender = meta.gender;
          verifiedSources.gender = 'DigiLocker';
        }

        if (meta.maskedNumber) {
          certNumbers.aadhaarMasked = meta.maskedNumber;
        }

        if (meta.state && !profile.state) {
          profile.state = meta.state;
          verifiedSources.state = 'DigiLocker';
        }
      }

      // 5. Ration Card -> White Ration Card / BPL status
      if (docTypeLower.includes('ration') || docTypeLower.includes('food security')) {
        profile.hasWhiteRationCard = true;
      }
    });

    profile.verifiedSources = verifiedSources;
    profile.certificateNumbers = certNumbers;

    // Recalculate profile completion percentage
    let score = 0;
    if (user.fullName || profile.fullName) score += 10;
    if (profile.age) score += 10;
    if (profile.gender) score += 10;
    if (profile.state) score += 15;
    if (profile.district) score += 5;
    if (profile.mandal) score += 5;
    if (profile.village) score += 5;
    if (profile.occupation) score += 15;
    if (profile.annualIncome !== null && profile.annualIncome !== undefined) score += 10;
    if (profile.category) score += 10;
    if (profile.landAcres !== undefined && profile.landAcres !== null) score += 5;
    profile.completionPercentage = Math.min(100, Math.max(20, score));

    // Save back to MongoDB or MemoryStore
    if (isMongoConnected()) {
      const dbUser = await User.findById(user._id);
      if (dbUser) {
        dbUser.profile = profile;
        if (!dbUser.digilocker) dbUser.digilocker = {};
        dbUser.digilocker.status = 'Verified';
        dbUser.digilocker.isConnected = true;
        dbUser.digilocker.lastSyncedAt = new Date();
        dbUser.digilocker.verifiedDocuments = verifiedDocuments;
        await dbUser.save();
        return dbUser;
      }
    } else {
      user.profile = profile;
      if (!user.digilocker) user.digilocker = {};
      user.digilocker.status = 'Verified';
      user.digilocker.isConnected = true;
      user.digilocker.lastSyncedAt = new Date();
      user.digilocker.verifiedDocuments = verifiedDocuments;
      return user;
    }

    return user;
  }

  /**
   * Disconnect user from DigiLocker and delete tokens & verified DigiLocker sources
   */
  async disconnect(userId) {
    if (isMongoConnected()) {
      const user = await User.findById(userId);
      if (!user) throw new Error('User not found.');

      user.digilocker = {
        status: 'Not Connected',
        isConnected: false,
        digilockerId: '',
        name: '',
        dob: '',
        gender: '',
        connectedAt: null,
        lastSyncedAt: null,
        accessToken: '',
        refreshToken: '',
        tokenExpiresAt: null,
        verifiedDocuments: [],
      };

      // Clear 'DigiLocker' from verifiedSources in profile
      if (user.profile && user.profile.verifiedSources) {
        const sources = user.profile.verifiedSources;
        Object.keys(sources).forEach((k) => {
          if (sources[k] === 'DigiLocker') {
            sources[k] = '';
          }
        });
      }

      await user.save();

      // Delete documents with source = 'DigiLocker'
      await Document.deleteMany({ userId: user._id, source: 'DigiLocker' });

      return user;
    } else {
      const user = memoryStore.users.find((u) => u._id.toString() === userId.toString());
      if (!user) throw new Error('User not found.');

      user.digilocker = {
        status: 'Not Connected',
        isConnected: false,
        digilockerId: '',
        name: '',
        dob: '',
        gender: '',
        connectedAt: null,
        lastSyncedAt: null,
        accessToken: '',
        refreshToken: '',
        tokenExpiresAt: null,
        verifiedDocuments: [],
      };

      if (user.profile && user.profile.verifiedSources) {
        const sources = user.profile.verifiedSources;
        Object.keys(sources).forEach((k) => {
          if (sources[k] === 'DigiLocker') {
            sources[k] = '';
          }
        });
      }

      // Filter out DigiLocker docs from memoryStore
      memoryStore.documents = memoryStore.documents.filter(
        (d) => !(d.userId?.toString() === userId.toString() && d.source === 'DigiLocker')
      );

      return user;
    }
  }
}

module.exports = new DigiLockerService();

