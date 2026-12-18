import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Role, User } from '@/lib/types';

/**
 * AuthContext menyimpan user yang sedang login dan menyediakannya
 * ke seluruh komponen lewat hook useAuth().
 * Token sendiri ada di cookie httpOnly yang dikelola browser, bukan di sini.
 */
interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  /** Bersihkan state lokal (dipakai saat logout atau sesi berakhir). */
  const clearSession = useCallback(() => {
    setUser(null);
    queryClient.clear(); // hapus cache data user sebelumnya
  }, [queryClient]);

  // Saat aplikasi dibuka: tanyakan ke server "saya siapa?". Jika cookie masih sah, user dipulihkan.
  useEffect(() => {
    api
      .get<User>('/auth/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  // api.ts mengirim event ini saat menerima 401 (sesi habis).
  useEffect(() => {
    window.addEventListener('nexcrm:logout', clearSession);
    return () => window.removeEventListener('nexcrm:logout', clearSession);
  }, [clearSession]);

  const login = async (email: string, password: string) => {
    const res = await api.post<{ user: User }>('/auth/login', { email, password });
    setUser(res.user);
  };

  const logout = async () => {
    await api.post('/auth/logout').catch(() => undefined); // server menghapus cookie
    clearSession();
  };

  const hasRole = (...roles: Role[]) => !!user && roles.includes(user.role);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser, hasRole }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}
