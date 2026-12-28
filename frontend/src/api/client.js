import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use((r) => r, (error) => {
  if (error.response?.status === 401 && !error.config.url.startsWith("/auth/")) window.dispatchEvent(new Event("logout"));
  return Promise.reject(error);
});

export const authRequest = (mode, body) => api.post(`/auth/${mode}`, body);
export const predictPrice = (payload) => api.post("/predict-price", payload);
export const goodDeal = (payload) => api.post("/good-deal", payload);
export const listCars = (params) => api.get("/cars", { params });
export const recommend = (params) => api.get("/recommendations", { params });
export const searchParts = (params) => api.get("/parts/search", { params });
export const checkCompatibility = (params) => api.get("/parts/compatibility", { params });
export const marketStats = () => api.get("/market/statistics");
export const marketMedian = (make) => api.get("/market/median-price", { params: make ? { make } : {} });
export const marketDashboard = () => api.get("/market/dashboard");
export const listMakes = (market = "MA") => api.get("/vehicles/makes", { params: { market } });
export const listModels = (make, market = "MA") => api.get("/vehicles/models", { params: { market, make } });
export const health = () => api.get("/health");

export default api;
