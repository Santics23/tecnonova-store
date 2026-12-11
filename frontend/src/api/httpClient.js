import axios from 'axios';

export const TOKEN_KEY = 'tecnonova.token';
export const SESSION_EXPIRED_EVENT = 'tecnonova:session-expired';

const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

httpClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }
    const status = error.response?.status;
    if (status === 401 && localStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    const apiError = new Error(error.response?.data?.message ?? 'No fue posible conectar con el servidor');
    apiError.status = status;
    return Promise.reject(apiError);
  }
);

export default httpClient;
