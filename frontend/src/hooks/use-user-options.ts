import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth';
import type { Role } from '@/lib/types';

/** Daftar pengguna untuk pilihan "Pemilik" (hanya diambil untuk Admin/Manajer). */
export function useUserOptions() {
  const { hasRole } = useAuth();
  return useQuery({
    queryKey: ['users', 'options'],
    queryFn: () => api.get<{ id: string; name: string; role: Role }[]>('/users/options'),
    enabled: hasRole('ADMIN', 'MANAGER'),
    staleTime: 5 * 60_000,
  });
}
