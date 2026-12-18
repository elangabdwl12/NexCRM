import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, tokenStorage } from '@/lib/api';
import type { Role, User } from '@/lib/types';

/**
 * AuthContext menyimpan user yang sedang login dan menyediakannya
 * ke seluruh komponen lewat hook useAuth().
 */
interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    queryClient.clear(); // hapus cache data user sebelumnya
  }, [queryClient]);

  // Saat aplikasi dibuka: jika ada token tersimpan, ambil data user dari /auth/me.
  useEffect(() => {
    if (!tokenStorage.get()) {
      setLoading(false);
      return;
    }
    api
      .get<User>('/auth/me')
      .then(setUser)
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false));
  }, []);

  // api.ts mengirim event ini saat menerima 401 (token kadaluarsa).
  useEffect(() => {
    window.addEventListener('nexcrm:logout', logout);
    return () => window.removeEventListener('nexcrm:logout', logout);
  }, [logout]);

  const login = async (email: string, password: string) => {
    const res = await api.post<{ accessToken: string; user: User }>('/auth/login', { email, password });
    tokenStorage.set(res.accessToken);
    setUser(res.user);
  };

  const hasRole = (...roles: Role[]) => !!user && roles.includes(user.role);

  return <AuthContext.Provider value={{ user, loading, login, logout, hasRole }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}
