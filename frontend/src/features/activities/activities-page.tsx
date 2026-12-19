import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { ACTIVITY_TYPES } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import type { Activity, ActivityType, Paginated } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState, PageHeader, Pagination, SearchInput } from '@/components/common';
import { ActivityFormDialog } from './activity-form-dialog';
import { ACTIVITY_ICONS } from './activity-timeline';

export function ActivitiesPage() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState<ActivityType | ''>('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const debounced = useDebounce(search);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['activities', { search: debounced, type, page }],
    queryFn: () => api.get<Paginated<Activity>>('/activities', { search: debounced, type, page, pageSize: 15 }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader
        title="Aktivitas"
        description="Riwayat komunikasi tim dengan lead dan pelanggan."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus /> Catat aktivitas
          </Button>
        }
      />
      <Card>
        <div className="flex flex-col gap-3 border-b px-4 pt-4">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Cari judul aktivitas"
          />
          <div className="flex gap-1 overflow-x-auto text-sm [scrollbar-width:none]" role="tablist" aria-label="Filter jenis">
            {[{ value: '' as const, label: 'Semua' }, ...(Object.keys(ACTIVITY_TYPES) as ActivityType[]).map((t) => ({ value: t, label: ACTIVITY_TYPES[t] }))].map((t) => (
              <button
                key={t.value}
                role="tab"
                aria-selected={type === t.value}
                onClick={() => {
                  setType(t.value);
                  setPage(1);
                }}
                className={cn(
                  'whitespace-nowrap border-b-2 px-3 py-2.5',
                  type === t.value ? 'border-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : data?.items.length === 0 ? (
          <EmptyState title="Belum ada aktivitas" />
        ) : (
          <>
            <ul className="divide-y">
              {data?.items.map((a) => {
                const Icon = ACTIVITY_ICONS[a.type];
                const target = a.lead ?? a.customer;
                const href = a.lead ? `/leads/${a.lead.id}` : a.customer ? `/customers/${a.customer.id}` : '#';
                return (
                  <li key={a.id} className="flex items-start gap-3 px-4 py-3.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-strong">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">
                        <span className="font-medium">{a.subject}</span>
                        <span className="text-muted-foreground"> · {ACTIVITY_TYPES[a.type]}</span>
                      </p>
                      {a.description && <p className="mt-0.5 truncate text-sm text-muted-foreground">{a.description}</p>}
                      <p className="mt-1 text-xs text-muted-foreground">
                        <Link to={href} className="font-medium text-foreground hover:text-primary-strong hover:underline">
                          {target?.company ?? target?.name}
                        </Link>{' '}
                        · {formatDate(a.date)}
                      </p>
                    </div>
                    <span className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex">
                      <Avatar name={a.user.name} />
                      {a.user.name}
                    </span>
                  </li>
                );
              })}
            </ul>
            <Pagination page={page} pageSize={15} total={data?.total ?? 0} onChange={setPage} />
          </>
        )}
      </Card>
      <ActivityFormDialog open={formOpen} onOpenChange={setFormOpen} invalidateKey={['activities']} />
    </>
  );
}
