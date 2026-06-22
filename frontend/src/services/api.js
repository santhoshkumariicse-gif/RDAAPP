import axios from 'axios';
import { getApiBaseUrl } from './runtimeConfig';

const apiBaseURL = getApiBaseUrl();

const api = axios.create({
  baseURL: apiBaseURL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// ─── Request interceptor: attach stored token ────────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor: handle 401 globally ──────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      delete api.defaults.headers.common['Authorization'];
      // Only redirect if not already on auth pages
      if (!window.location.pathname.startsWith('/login') &&
          !window.location.pathname.startsWith('/register')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth API ─────────────────────────────────────────────────────────────────
export const authAPI = {
  uploadAvatar: (formData) => api.post('/auth/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.put(`/auth/reset-password/${token}`, { password }),
  verifyEmail: (token) => api.get(`/auth/verify-email/${token}`),
};

// ─── Driver API ───────────────────────────────────────────────────────────────
export const driverAPI = {
  search: (params) => api.get('/drivers', { params }),
  getById: (id) => api.get(`/drivers/${id}`),
  updateProfile: (data) => api.put('/drivers/profile', data),
  updateAvailability: (data) => api.put('/drivers/availability', data),
  getMyBookings: (params) => api.get('/drivers/my-bookings', { params }),
  getAnalytics: () => api.get('/drivers/analytics'),
  updateLiveLocation: (data) => api.put('/drivers/live-location', data),
  stopLiveLocation: () => api.put('/drivers/live-location/stop'),
};

// ─── Owner API ────────────────────────────────────────────────────────────────
export const ownerAPI = {
  updateProfile: (data) => api.put('/owners/profile', data),
  getLorries: () => api.get('/owners/lorries'),
  addLorry: (data) => api.post('/owners/lorries', data),
  updateLorry: (id, data) => api.put(`/owners/lorries/${id}`, data),
  deleteLorry: (id) => api.delete(`/owners/lorries/${id}`),
  getMyBookings: (params) => api.get('/owners/my-bookings', { params }),
  getAnalytics: () => api.get('/owners/analytics'),
  getLiveTracking: () => api.get('/owners/live-tracking'),
  postLoad: (data) => api.post('/owners/loads', data),
};

// ─── Booking API ──────────────────────────────────────────────────────────────
export const bookingAPI = {
  create: (data) => api.post('/bookings', data),
  getById: (id) => api.get(`/bookings/${id}`),
  confirm: (id) => api.put(`/bookings/${id}/confirm`),
  start: (id) => api.put(`/bookings/${id}/start`),
  cancel: (id, reason) => api.put(`/bookings/${id}/cancel`, { reason }),
  complete: (id) => api.put(`/bookings/${id}/complete`),
  review: (id, data) => api.post(`/bookings/${id}/review`, data),
};

// ─── Admin API ────────────────────────────────────────────────────────────────
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  toggleUserStatus: (userId) => api.put(`/admin/users/${userId}/toggle-status`),
  getBookings: (params) => api.get('/admin/bookings', { params }),
  getAnalytics: () => api.get('/admin/analytics'),
  getAllData: () => api.get('/admin/all-data'),
};

// ─── Wallet API ───────────────────────────────────────────────────────────────
export const walletAPI = {
  getWallet: () => api.get('/wallet'),
  getTransactions: (params) => api.get('/wallet/transactions', { params }),
  addFunds: (amount, description) => api.post('/wallet/add-funds', { amount, description }),
  withdraw: (amount, description) => api.post('/wallet/withdraw', { amount, description }),
};

// ─── Payment API ──────────────────────────────────────────────────────────────
export const paymentAPI = {
  createRazorpayPaymentLink: (data) => api.post('/payment/create-checkout-session', data),
};

export default api;
