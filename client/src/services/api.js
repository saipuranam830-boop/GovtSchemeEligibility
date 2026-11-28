import axios from 'axios';

const getBaseUrl = () => {
  // Check user-stored override or environment variable
  const storedUrl = typeof localStorage !== 'undefined'
    ? (localStorage.getItem('govtschemeeligibility_api_url') || localStorage.getItem('schemesaathi_api_url'))
    : null;
  if (storedUrl) {
    return storedUrl;
  }

  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  // Pure Web Browser React.js (Vite dev proxy or same-origin backend)
  return '/api';
};

const api = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('govtschemeeligibility_token') || localStorage.getItem('schemesaathi_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response Interceptor: Handle unauthenticated responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Optional: Clear token if expired
    }
    return Promise.reject(error);
  }
);

// Auth Services
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  googleAuth: (data) => api.post('/auth/google', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  verifyOtp: (data) => api.post('/auth/verify-otp', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  getMe: () => api.get('/auth/me'),
};

// User Profile Services
export const userApi = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
};

// Schemes Services
export const schemeApi = {
  getSchemes: (params) => api.get('/schemes', { params }),
  getUpcoming: () => api.get('/schemes/upcoming'),
  getNewSchemes: () => api.get('/schemes/new'),
  getEligible: () => api.get('/schemes/eligible'),
  getSchemeById: (id) => api.get(`/schemes/${id}`),
  createScheme: (data) => api.post('/schemes', data),
  updateScheme: (id, data) => api.put(`/schemes/${id}`, data),
  deleteScheme: (id) => api.delete(`/schemes/${id}`),
};

// Eligibility Services
export const eligibilityApi = {
  checkEligibility: (data) => api.post('/eligibility/check', data),
};

// AI Agent Chat Services
export const aiApi = {
  chat: (data) => api.post('/ai/chat', data),
};

// Document Services
export const documentApi = {
  upload: (formData) => api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  confirmAutofill: (data) => api.post('/documents/confirm-autofill', data),
  getDocuments: () => api.get('/documents'),
  verifyDocument: (data) => api.post('/documents/verify', data),
  deleteDocument: (id) => api.delete(`/documents/${id}`),
};

// Saved Schemes Services
export const savedApi = {
  getSaved: () => api.get('/saved'),
  saveScheme: (schemeId, data = {}) => api.post(`/saved/${schemeId}`, data),
  removeSaved: (schemeId) => api.delete(`/saved/${schemeId}`),
};

// Deadline Services
export const deadlineApi = {
  getDeadlines: () => api.get('/deadlines'),
  toggleNotifications: (data) => api.post('/deadlines/notifications', data),
};

// Admin & Pipeline Services
export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  seed: () => api.post('/admin/seed'),
  
  // Scheme Update Pipeline APIs
  checkSourcesNow: () => api.post('/admin/pipeline/check-now'),
  getSources: () => api.get('/admin/pipeline/sources'),
  addSource: (data) => api.post('/admin/pipeline/sources', data),
  updateSource: (id, data) => api.put(`/admin/pipeline/sources/${id}`, data),
  getPending: () => api.get('/admin/pipeline/pending'),
  getHistory: () => api.get('/admin/pipeline/history'),
  approveScheme: (id) => api.post(`/admin/pipeline/approve/${id}`),
  rejectScheme: (id, data = {}) => api.post(`/admin/pipeline/reject/${id}`, typeof data === 'string' ? { reason: data } : data),
  editPending: (id, data) => api.put(`/admin/pipeline/edit/${id}`, data),
  getPipelineStats: () => api.get('/admin/pipeline/stats'),
};

// DigiLocker Official Verification Services
export const digilockerApi = {
  getAuthUrl: (redirectUri) =>
    api.get(`/digilocker/auth-url${redirectUri ? `?redirectUri=${encodeURIComponent(redirectUri)}` : ''}`),
  getStatus: () => api.get('/digilocker/status'),
  getDocuments: () => api.get('/digilocker/documents'),
  pullDocument: (data) => api.post('/digilocker/pull-document', data),
  refresh: () => api.post('/digilocker/refresh'),
  disconnect: () => api.post('/digilocker/disconnect'),
};

export default api;
