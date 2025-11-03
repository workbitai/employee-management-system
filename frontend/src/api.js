import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_BACKEND_URL || "https://bitai-backend.onrender.com",
  // withCredentials: true, // Uncomment if backend uses cookie-based auth
});

// Correct login path with full /api prefix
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
