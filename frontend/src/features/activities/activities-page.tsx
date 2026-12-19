import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { ACTIVITY_TYPES } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import type { Activity, ActivityType, Paginated } from '@/lib/types';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState, PageHeader, Pagination, SearchInput, FilterTabs } from '@/components/common';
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
          <FilterTabs
            id="filter-jenis"
            label="Filter jenis"
            value={type}
            options={[{ value: '' as const, label: 'Semua' }, ...(Object.keys(ACTIVITY_TYPES) as ActivityType[]).map((t) => ({ value: t, label: ACTIVITY_TYPES[t] }))]}
            onChange={(v) => {
              setType(v);
              setPage(1);
            }}
          />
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
            <ul className="nx-stagger divide-y divide-border/60">
              {data?.items.map((a) => {
                const Icon = ACTIVITY_ICONS[a.type];
                const target = a.lead ?? a.customer;
                const href = a.lead ? `/leads/${a.lead.id}` : a.customer ? `/customers/${a.customer.id}` : '#';
                return (
                  <li key={a.id} className="flex items-start gap-3 px-4 py-3.5 transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--lime)_7%,transparent)]">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-ink text-lime dark:bg-lime dark:text-ink">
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
