import axios from 'axios';
const backendAPI = import.meta.env.VITE_BACKEND_API;
const api = axios.create({
  baseURL: `${backendAPI}/`,
});

api.interceptors.request.use((config) => {
  const requestUrl = (config.url || "").replace(/^\/+/, "");
  const isClientAccountRequest = requestUrl.startsWith("client/account");
  const isClientBookingRequest = requestUrl === "appointments/book";
  const token = localStorage.getItem(
    isClientAccountRequest || isClientBookingRequest
      ? "clientToken"
      : "token"
  );
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers?.Authorization) {
    delete config.headers.Authorization;
  }
  return config;
});

export default api;