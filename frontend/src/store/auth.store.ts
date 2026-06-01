import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api, { setAuthStore } from '../lib/api';

interface User {
  id: string;
  email: string;
  role: string;
  mustChangePassword: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  setToken: (token: string) => void;
  login: (email: string, password: string) => Promise<void>;
  setNewToken: (accessToken: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      setToken: (token) => {
        set({ token });
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      },

      setNewToken: (accessToken: string) => {
        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        const payload = JSON.parse(atob(accessToken.split('.')[1]));
        set({
          token: accessToken,
          user: { id: payload.sub, email: payload.email, role: payload.role, mustChangePassword: payload.mustChangePassword ?? false },
        });
      },

      login: async (email, password) => {
        const res = await api.post('/auth/login', { email, password });
        const { accessToken } = res.data;
        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        const payload = JSON.parse(atob(accessToken.split('.')[1]));
        set({
          token: accessToken,
          user: { id: payload.sub, email: payload.email, role: payload.role, mustChangePassword: payload.mustChangePassword ?? false },
        });
      },

      logout: async () => {
        try { await api.post('/auth/logout'); } catch {}
        delete api.defaults.headers.common['Authorization'];
        set({ user: null, token: null });
        window.location.href = '/login';
      },

      isAuthenticated: () => !!get().token,
    }),
    {
      name: 'auth-storage',
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          api.defaults.headers.common['Authorization'] = `Bearer ${state.token}`;
        }
      },
    },
  ),
);

setAuthStore(useAuthStore);
