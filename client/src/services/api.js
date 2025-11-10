import axios from 'axios';

// Use environment variable or default to relative path for nginx proxy
const API_URL = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

// Task API
export const taskAPI = {
  getAll: (params) => api.get('/tasks', { params }),
  getById: (id) => api.get(`/tasks/${id}`),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  delete: (id) => api.delete(`/tasks/${id}`),
  getSubtasks: (id) => api.get(`/tasks/${id}/subtasks`),
};

// Project API
export const projectAPI = {
  getAll: () => api.get('/projects'),
  getById: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
};

// Team API
export const teamAPI = {
  getAll: () => api.get('/teams'),
  getById: (id) => api.get(`/teams/${id}`),
  create: (data) => api.post('/teams', data),
  update: (id, data) => api.put(`/teams/${id}`, data),
  delete: (id) => api.delete(`/teams/${id}`),
  join: (data) => api.post('/teams/join', data),
  addMember: (teamId, userId) => api.post(`/teams/${teamId}/members`, { userId }),
};

// AI API
export const aiAPI = {
  prioritize: (taskIds) => api.post('/ai/prioritize', { taskIds }),
  summarize: (projectId) => api.get(`/ai/summary/${projectId}`),
  chat: (message, context) => api.post('/ai/assistant/chat', { message, context }),
  schedule: (taskIds, startDate, endDate) => 
    api.post('/ai/schedule', { taskIds, startDate, endDate }),
};

// Gamification API
export const gamificationAPI = {
  completeTask: (taskId) => api.post(`/gamification/complete-task/${taskId}`),
  getLeaderboard: (params) => api.get('/gamification/leaderboard', { params }),
  getStats: () => api.get('/gamification/stats'),
};

// Notification API
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  generateMotivational: () => api.post('/notifications/generate-motivational'),
};

