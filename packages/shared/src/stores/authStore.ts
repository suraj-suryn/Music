import { create } from 'zustand';
import { User } from '../types';
import axios from 'axios';

const SERVER_URL = (typeof window !== 'undefined' && (window as any).__GROOVESYNC_SERVER_URL__)
  || (typeof process !== 'undefined' && (process.env.VITE_SERVER_URL || process.env.EXPO_PUBLIC_SERVER_URL))
  || 'http://localhost:4000';

const api = axios.create({ baseURL: `${SERVER_URL}/api`, withCredentials: true });

interface AuthStore {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<boolean>;
  clearError: () => void;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  accessToken: null,
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/login', { email, password });
      set({ user: data.user, accessToken: data.accessToken, loading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.error || 'Login failed', loading: false });
    }
  },

  register: async (email, username, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/register', { email, username, password });
      set({ user: data.user, accessToken: data.accessToken, loading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.error || 'Registration failed', loading: false });
    }
  },

  logout: async () => {
    try { await api.post('/auth/logout'); } catch {}
    set({ user: null, accessToken: null });
  },

  refreshToken: async () => {
    try {
      const { data } = await api.post('/auth/refresh');
      set({ accessToken: data.accessToken });
      return true;
    } catch {
      set({ user: null, accessToken: null });
      return false;
    }
  },

  clearError: () => set({ error: null }),
}));

// Axios interceptor for attaching access token
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export { api };
