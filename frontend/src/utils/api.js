import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth Endpoints
export const registerUser = async (userData) => {
  const response = await api.post('/api/auth/register', userData);
  return response.data;
};

export const loginUser = async (credentials) => {
  const response = await api.post('/api/auth/login', credentials);
  return response.data;
};

// Analysis Endpoints
export const analyzeSymptoms = async (symptomsData) => {
  const response = await api.post('/api/analyze', symptomsData);
  return response.data;
};

// Chat Endpoints
export const sendChatMessage = async (chatData) => {
  const response = await api.post('/api/chat', chatData);
  return response.data;
};

// History Endpoints
export const getHistory = async (params = {}) => {
  const response = await api.get('/api/history', { params });
  return response.data;
};

export const getReport = async (reportId) => {
  const response = await api.get(`/api/history/${reportId}`);
  return response.data;
};

export const deleteReport = async (reportId) => {
  const response = await api.delete(`/api/history/${reportId}`);
  return response.data;
};

// PDF Report Download Endpoint (returns a raw file blob)
export const downloadPDF = async (reportId) => {
  const response = await api.get(`/api/report/pdf/${reportId}`, {
    responseType: 'blob'
  });
  return response.data;
};

export default api;
