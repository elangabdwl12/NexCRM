import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { api } from '@/lib/api';
import type { AuditLog } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AuditItem } from './audit-item';

/**
 * Panel "Riwayat perubahan" di halaman detail lead / pelanggan.
 * Query key diawali 'audit-logs' sehingga ikut diperbarui saat data diubah (lihat invalidateQueries).
 */
export function EntityHistory({ type, id }: { type: 'LEAD' | 'CUSTOMER'; id: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', type, id],
    queryFn: () => api.get<AuditLog[]>(`/audit-logs/${type}/${id}`),
  });

  return (
    <Card role="region" aria-label="Riwayat perubahan">
      <CardHeader>
        <CardTitle>Riwayat perubahan</CardTitle>
        <History className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="px-0 pb-2">
        {isLoading ? (
          <div className="space-y-2 px-5">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : !data?.length ? (
          <p className="px-5 pb-3 text-sm text-muted-foreground">Belum ada perubahan tercatat.</p>
        ) : (
          <ul className="nx-stagger max-h-96 divide-y divide-border/60 overflow-y-auto" data-lenis-prevent>
            {data.map((log) => (
              <AuditItem key={log.id} log={log} compact />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
