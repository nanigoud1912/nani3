// API Configuration and Helper Functions
class APIClient {
  constructor() {
    this.baseURL = 'http://localhost:4000/api';
    this.token = localStorage.getItem('hackhive_token');
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('hackhive_token', token);
    } else {
      localStorage.removeItem('hackhive_token');
    }
  }

  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: this.getHeaders(),
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Authentication endpoints
  async signup(userData) {
    return this.request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async login(credentials) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async getMe() {
    return this.request('/auth/me');
  }

  // Modules endpoints
  async getModules() {
    return this.request('/modules');
  }

  async getModule(id) {
    return this.request(`/modules/${id}`);
  }

  async createModule(moduleData) {
    return this.request('/modules', {
      method: 'POST',
      body: JSON.stringify(moduleData),
    });
  }

  // Progress endpoints
  async getMyProgress() {
    return this.request('/progress/my');
  }

  async updateProgress(progressData) {
    return this.request('/progress', {
      method: 'POST',
      body: JSON.stringify(progressData),
    });
  }

  // Health check
  async healthCheck() {
    try {
      const response = await fetch('http://localhost:3000/health');
      return response.ok;
    } catch {
      return false;
    }
  }
}

// Create global API client instance
window.apiClient = new APIClient();

export { APIClient };