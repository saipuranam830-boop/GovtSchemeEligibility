// In-memory data store for standalone testing when MongoDB daemon is not running

class MemoryStore {
  constructor() {
    this.users = [];
    this.schemes = [];
    this.documents = [];
    this.savedSchemes = [];
    this.auditLogs = [];
    this.otpStore = new Map(); // mobile/email -> { otp, expiresAt }
    this.oauthStates = new Map(); // state -> { userId, redirectUri, createdAt }
    this.ragChunks = [];
    this.isInitialized = false;
  }

  init(initialSchemes = [], initialChunks = [], initialUsers = []) {
    if (!this.isInitialized) {
      this.schemes = [...initialSchemes];
      this.ragChunks = [...initialChunks];
      this.users = initialUsers.map((u) => ({
        _id: u._id || this.generateId(),
        ...u,
        digilocker: u.digilocker || {
          status: 'Not Connected',
          isConnected: false,
          digilockerId: '',
          name: '',
          dob: '',
          gender: '',
          connectedAt: null,
          lastSyncedAt: null,
          verifiedDocuments: [],
        },
      }));
      this.isInitialized = true;
    }
  }

  // Generic helpers
  generateId() {
    return Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
  }
}

const memoryStore = new MemoryStore();

module.exports = memoryStore;
