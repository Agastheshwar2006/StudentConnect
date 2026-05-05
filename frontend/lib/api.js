import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data)
};

// Match API
export const matchAPI = {
  randomMatch: () => api.post('/match/random'),
  interestMatch: () => api.post('/match/interest'),
  nextMatch: (data) => api.post('/match/next', data),
  reportUser: (data) => api.post('/match/report', data),
  blockUser: (data) => api.post('/match/block', data)
};

// Chat API
export const chatAPI = {
  getMessages: (roomId, page = 1) => api.get(`/chat/${roomId}?page=${page}`),
  sendMessage: (data) => api.post('/chat/send', data)
};

// Hackathon API
export const hackathonAPI = {
  getAll: (params) => api.get('/hackathons', { params }),
  getOne: (id) => api.get(`/hackathons/${id}`),
  create: (data) => api.post('/hackathons', data),
  register: (id) => api.post(`/hackathons/${id}/register`)
};

export default api;
