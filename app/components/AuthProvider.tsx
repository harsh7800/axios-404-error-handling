'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import axios from 'axios';
import {
  apiDefault,
  installUnauthorizedInterceptor,
  setUnauthorizedHandler,
  type UnauthorizedPayload,
} from '@/lib/api';

type User = { username: string };

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  sessionExpired: UnauthorizedPayload | null;
  clearSessionExpired: () => void;
  login: (username: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState<UnauthorizedPayload | null>(null);

  const clearSessionExpired = useCallback(() => setSessionExpired(null), []);

  const refresh = useCallback(async () => {
    try {
      const { data } = await apiDefault.get<{ success: boolean; user?: User }>('/api/auth/me');
      setUser(data.success && data.user ? data.user : null);
    } catch {
      setUser(null);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiDefault.post('/api/auth/logout');
    } finally {
      setSessionExpired(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    installUnauthorizedInterceptor();
    setUnauthorizedHandler((payload) => {
      setUser(null);
      setSessionExpired(payload);
    });
    void refresh().finally(() => setLoading(false));

    return () => setUnauthorizedHandler(null);
  }, [refresh]);

  const login = useCallback(
    async (username: string, password: string) => {
      try {
        const { data } = await apiDefault.post<{ success: boolean; user?: User; message?: string }>(
          '/api/auth/login',
          { username, password },
        );
        if (data.success && data.user) {
          setSessionExpired(null);
          setUser(data.user);
          return { ok: true };
        }
        return { ok: false, message: data.message ?? 'Login failed' };
      } catch (error) {
        const message =
          axios.isAxiosError(error) && error.response?.data
            ? String(
                (error.response.data as { message?: string }).message ??
                  'Invalid username or password',
              )
            : 'Login failed';
        return { ok: false, message };
      }
    },
    [],
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionExpired,
      clearSessionExpired,
      login,
      logout,
      refresh,
    }),
    [user, loading, sessionExpired, clearSessionExpired, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}