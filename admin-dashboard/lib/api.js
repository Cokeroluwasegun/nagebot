import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const adminKey = process.env.NEXT_PUBLIC_ADMIN_PASSWORD;
    if (adminKey) {
      config.headers['X-Admin-Key'] = adminKey;
    }
  }
  return config;
});

export const adminAPI = {
  getOverview: () => api.get('/admin/overview'),
  getAnalytics: (days = 30) => api.get(`/admin/analytics?days=${days}`),
  getMonitoring: () => api.get('/admin/monitoring'),
  getBilling: () => api.get('/admin/billing'),
  markInvoicePaid: (id) => api.patch(`/admin/billing/invoices/${id}/paid`),
  getClients: () => api.get('/admin/clients'),
  createClient: (data) => api.post('/admin/clients', data),
  updateClient: (id, data) => api.put(`/admin/clients/${id}`, data),
  toggleClientStatus: (id) => api.patch(`/admin/clients/${id}/status`),
  deleteClient: (id) => api.delete(`/admin/clients/${id}`),
  getSupportTickets: () => api.get('/admin/support/tickets'),
  replyToTicket: (id, message) => api.post(`/admin/support/tickets/${id}/reply`, { message }),
  updateTicketStatus: (id, status) => api.patch(`/admin/support/tickets/${id}/status`, { status }),
  getSettings: () => api.get('/admin/settings'),
  saveSettings: (section, data) => api.put(`/admin/settings/${section}`, data)
};

export default api;
