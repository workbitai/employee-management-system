import axios from "axios";

// const api = axios.create({
//   baseURL: process.env.REACT_APP_BACKEND_URL || "http://localhost:9000",
//   withCredentials: true,
//   headers: {
//     'Content-Type': 'application/json',
//   }
// });

const api = axios.create({
  baseURL: process.env.REACT_APP_BACKEND_URL || "https://employee-management-system-icyz.onrender.com",
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Request interceptor to attach JWT token from localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle 401 errors (token expired/invalid)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/api/auth/login');
    if (error.response?.status === 401 && !isLoginRequest) {
      // Token expired or invalid - clear auth and redirect to login hash route
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.hash !== '#/login') {
        window.location.hash = '#/login';
      }
    }
    return Promise.reject(error);
  }
);

// Login function - doesn't need token in header
export const login = async (email, password) => {
  const { data } = await api.post("/api/auth/login", { email, password });
  return data;
};

export default api;

// Utility to safely handle missing routes
export async function safeGet(path) {
  try {
    const { data } = await api.get(path);
    return data;
  } catch (err) {
    if (err?.response?.status === 404) return null;
    throw err;
  }
}
