import axios from 'axios';

const KEY = 'sms_session';
export const sessionStore = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  set(s) { localStorage.setItem(KEY, JSON.stringify(s)); },
  clear() { localStorage.removeItem(KEY); },
};

const baseURL = import.meta.env.VITE_API_URL || '/api';
const api = axios.create({ baseURL });

api.interceptors.request.use((cfg) => {
  const s = sessionStore.get();
  if (s?.access_token) cfg.headers.Authorization = `Bearer ${s.access_token}`;
  return cfg;
});

// On 401, try ONE silent refresh with the refresh token, then replay the request.
let refreshing = null;
api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config;
    const s = sessionStore.get();
    if (error.response?.status === 401 && s?.refresh_token && original && !original._retry && !original.url.includes('/auth/')) {
      original._retry = true;
      try {
        refreshing = refreshing || axios.post(`${baseURL}/auth/refresh`, { refresh_token: s.refresh_token }).finally(() => { refreshing = null; });
        const { data } = await refreshing;
        sessionStore.set(data.session);
        original.headers.Authorization = `Bearer ${data.session.access_token}`;
        return api(original);
      } catch {
        sessionStore.clear();
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (e) =>
  e?.response?.data?.errors?.map((x) => x.message).join(' ') || e?.response?.data?.message || e?.message || 'Something went wrong';

export default api;
