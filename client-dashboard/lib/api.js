import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// API methods
export const authAPI = {
  login: (phone, password) => api.post('/auth/login', { phone, password }),
  getMe: () => api.get('/auth/me'),
};

export const productsAPI = {
  getAll: (availableOnly = true) => api.get(`/products?available_only=${availableOnly}`),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  search: (query) => api.get(`/products/search?q=${query}`),
};

export const servicesAPI = {
  getAll: (availableOnly = true) => api.get(`/services?available_only=${availableOnly}`),
  getById: (id) => api.get(`/services/${id}`),
  create: (data) => api.post('/services', data),
  update: (id, data) => api.put(`/services/${id}`, data),
  delete: (id) => api.delete(`/services/${id}`),
};

export const ordersAPI = {
  getAll: (status, limit) => api.get(`/orders?status=${status || ''}&limit=${limit || 50}`),
  getByNumber: (orderNumber) => api.get(`/orders/${orderNumber}`),
  confirm: (orderNumber) => api.post(`/orders/${orderNumber}/confirm`),
  cancel: (orderNumber, reason) => api.post(`/orders/${orderNumber}/cancel`, { reason }),
  markPaid: (orderNumber, paymentMethod) => api.post(`/orders/${orderNumber}/mark-paid`, { payment_method: paymentMethod }),
  updateStatus: (orderNumber, status) => api.put(`/orders/${orderNumber}/status`, { status }),
};

export const projectsAPI = {
  getAll: (status, limit) => api.get(`/projects?status=${status || ''}&limit=${limit || 50}`),
  getByNumber: (projectNumber) => api.get(`/projects/${projectNumber}`),
  confirm: (projectNumber) => api.post(`/projects/${projectNumber}/confirm`),
  cancel: (projectNumber, reason) => api.post(`/projects/${projectNumber}/cancel`, { reason }),
  markDepositPaid: (projectNumber) => api.post(`/projects/${projectNumber}/mark-deposit-paid`),
  markPaid: (projectNumber) => api.post(`/projects/${projectNumber}/mark-paid`),
  complete: (projectNumber) => api.post(`/projects/${projectNumber}/complete`),
};

export const customersAPI = {
  getAll: () => api.get('/customers'),
  getById: (id) => api.get(`/customers/${id}`),
  search: (query) => api.get(`/customers/search?q=${query}`),
  update: (id, data) => api.put(`/customers/${id}`, data),
  getTopSpenders: (limit) => api.get(`/customers/top/spenders?limit=${limit || 10}`),
};

export const analyticsAPI = {
  getDaily: () => api.get('/analytics/daily'),
  getRange: (startDate, endDate) => api.get(`/analytics/range?start_date=${startDate}&end_date=${endDate}`),
  getRevenueTrend: () => api.get('/analytics/revenue-trend'),
  getTopItems: (limit) => api.get(`/analytics/top-items?limit=${limit || 10}`),
  getCustomerGrowth: () => api.get('/analytics/customer-growth'),
  getDashboard: () => api.get('/analytics/dashboard'),
};

export const businessAPI = {
  getConfig: () => api.get('/business/config'),
  updateConfig: (data) => api.put('/business/config', data),
  getWhatsAppStatus: () => api.get('/business/whatsapp-status'),
};