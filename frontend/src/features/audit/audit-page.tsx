import { Fragment, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import type { AuditAction, AuditEntity, AuditLog, Paginated } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { useDebounce } from '@/hooks/use-debounce';
import { useUserOptions } from '@/hooks/use-user-options';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState, FilterTabs, PageHeader, Pagination, SearchInput } from '@/components/common';
import { ACTION_LABELS, ENTITY_LABELS } from './audit-format';
import { AuditItem } from './audit-item';

const PAGE_SIZE = 20;

function dayLabel(value: string) {
  const d = new Date(value);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 864e5);
  if (d.toDateString() === today.toDateString()) return 'Hari ini';
  if (d.toDateString() === yesterday.toDateString()) return 'Kemarin';
  return formatDate(d);
}

/**
 * Halaman Riwayat (audit log), khusus Admin & Manajer.
 * Menampilkan semua perubahan data dan aktivitas login, terbaru di atas.
 * Data hanya bisa dibaca: tidak ada tombol ubah/hapus, karena log harus bisa dipercaya.
 */
export function AuditPage() {
  const [search, setSearch] = useState('');
  const [entityType, setEntityType] = useState<AuditEntity | ''>('');
  const [action, setAction] = useState<AuditAction | ''>('');
  const [actorId, setActorId] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  const { data: users } = useUserOptions();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['audit-logs', { search: debounced, entityType, action, actorId, page }],
    queryFn: () =>
      api.get<Paginated<AuditLog>>('/audit-logs', { search: debounced, entityType, action, actorId, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  // Setiap filter berubah, kembali ke halaman 1.
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Riwayat"
        description="Catatan otomatis siapa mengubah apa dan kapan. Tidak bisa diubah atau dihapus."
      />
      <Card>
        <div className="flex flex-col gap-3 border-b px-4 pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <SearchInput value={search} onChange={reset(setSearch)} placeholder="Cari nama data, invoice, email" />
            <Select
              value={action}
              onChange={(e) => reset(setAction)(e.target.value as AuditAction | '')}
              aria-label="Filter aksi"
              className="w-full sm:w-44"
            >
              <option value="">Semua aksi</option>
              {(Object.keys(ACTION_LABELS) as AuditAction[]).map((a) => (
                <option key={a} value={a}>
                  {ACTION_LABELS[a]}
                </option>
              ))}
            </Select>
            <Select
              value={actorId}
              onChange={(e) => reset(setActorId)(e.target.value)}
              aria-label="Filter pengguna"
              className="w-full sm:w-48"
            >
              <option value="">Semua pengguna</option>
              {users?.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
          </div>
          <FilterTabs
            id="filter-data"
            label="Filter jenis data"
            value={entityType}
            options={[
              { value: '' as const, label: 'Semua' },
              ...(Object.keys(ENTITY_LABELS) as AuditEntity[]).map((t) => ({ value: t, label: ENTITY_LABELS[t] })),
            ]}
            onChange={reset(setEntityType)}
          />
        </div>

        {error ? (
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : data?.items.length === 0 ? (
          <EmptyState title="Belum ada riwayat" description="Coba ubah filter atau kata pencarian." />
        ) : (
          <>
            <ul className="nx-stagger divide-y divide-border/60" aria-label="Daftar riwayat">
              {data?.items.map((log, i) => {
                // Judul tanggal ("Hari ini", "Kemarin", "12 Des 2026") setiap kali harinya berganti.
                const day = dayLabel(log.createdAt);
                const showDay = i === 0 || dayLabel(data.items[i - 1].createdAt) !== day;
                return (
                  <Fragment key={log.id}>
                    {showDay && (
                      <li className="bg-muted/40 px-4 py-2 text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {day}
                      </li>
                    )}
                    <AuditItem log={log} />
                  </Fragment>
                );
              })}
            </ul>
            <Pagination page={page} pageSize={PAGE_SIZE} total={data?.total ?? 0} onChange={setPage} />
          </>
        )}
      </Card>
      <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 text-primary-strong" />
        Password tidak pernah dicatat. Hanya fakta bahwa password diganti atau direset.
      </p>
    </>
  );
}
