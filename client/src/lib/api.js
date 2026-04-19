const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

class ApiClient {
  constructor() {
    this.token = null;
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('auth_token');
    }
  }

  setToken(token) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
  }

  async request(endpoint, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;

    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || `Request failed: ${res.status}`);
    }
    return data;
  }

  get(endpoint) { return this.request(endpoint); }
  post(endpoint, body) { return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) }); }
  put(endpoint, body) { return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }); }
  delete(endpoint) { return this.request(endpoint, { method: 'DELETE' }); }

  async uploadCSV(file) {
    const formData = new FormData();
    formData.append('file', file);
    const headers = {};
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const res = await fetch(`${API_BASE}/contacts/upload-csv`, { method: 'POST', headers, body: formData });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data;
  }

  // Auth
  login(email, password) { return this.post('/auth/login', { email, password }); }
  register(email, password, name) { return this.post('/auth/register', { email, password, name }); }
  getMe() { return this.get('/auth/me'); }

  // Campaigns
  getCampaigns() { return this.get('/campaigns'); }
  getCampaign(id) { return this.get(`/campaigns/${id}`); }
  createCampaign(data) { return this.post('/campaigns', data); }
  updateCampaign(id, data) { return this.put(`/campaigns/${id}`, data); }
  deleteCampaign(id) { return this.delete(`/campaigns/${id}`); }
  addContactsToCampaign(id, contactIds, customVars) { return this.post(`/campaigns/${id}/contacts`, { contactIds, customVars }); }
  startCampaign(id) { return this.post(`/campaigns/${id}/start`, {}); }
  pauseCampaign(id) { return this.post(`/campaigns/${id}/pause`, {}); }

  // Contacts
  getContacts(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.get(`/contacts${qs ? '?' + qs : ''}`);
  }
  createContact(data) { return this.post('/contacts', data); }
  updateContact(id, data) { return this.put(`/contacts/${id}`, data); }
  deleteContact(id) { return this.delete(`/contacts/${id}`); }

  // Templates
  getTemplates(role) { return this.get(`/templates${role ? '?role=' + role : ''}`); }
  getTemplate(id) { return this.get(`/templates/${id}`); }
  createTemplate(data) { return this.post('/templates', data); }
  updateTemplate(id, data) { return this.put(`/templates/${id}`, data); }
  deleteTemplate(id) { return this.delete(`/templates/${id}`); }
  previewTemplate(id, customVars) { return this.post(`/templates/${id}/preview`, { customVars }); }

  // Emails
  getEmails(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.get(`/emails${qs ? '?' + qs : ''}`);
  }
  getEmail(id) { return this.get(`/emails/${id}`); }

  // Analytics
  getAnalytics() { return this.get('/analytics'); }
  getCampaignAnalytics(id) { return this.get(`/analytics/campaign/${id}`); }
  checkReplies() { return this.post('/analytics/check-replies', {}); }
  checkFollowUps() { return this.post('/analytics/check-followups', {}); }
}

const api = new ApiClient();
export default api;
