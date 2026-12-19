import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { TRANSACTION_STATUS } from '@/lib/constants';
import { formatRupiahShort } from '@/lib/format';
import type { Paginated, Transaction, TransactionStatus } from '@/lib/types';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, Td, Th } from '@/components/ui/table';
import { DateCell, DueCell, EntityCell, MobileCard, MobileList, MoneyCell, RowActions } from '@/components/table-cells';
import { ConfirmDelete, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, StatusBadge, FilterTabs } from '@/components/common';
import { StatCard } from '@/components/stat-card';
import { TransactionFormDialog } from './transaction-form-dialog';

type Response = Paginated<Transaction> & {
  summary: Record<TransactionStatus, number>;
};

export function TransactionsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TransactionStatus | ''>('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const debounced = useDebounce(search);
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['transactions', { search: debounced, status, page }],
    queryFn: () =>
      api.get<Response>('/transactions', {
        search: debounced,
        status,
        page,
        pageSize: 10,
      }),
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    queryClient.invalidateQueries({ queryKey: ['customers'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const markPaid = useMutation({
    mutationFn: (id: string) => api.patch(`/transactions/${id}`, { status: 'PAID' }),
    onSuccess: () => {
      invalidate();
      toast.success('Transaksi ditandai lunas');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/transactions/${id}`),
    onSuccess: () => {
      invalidate();
      toast.success('Transaksi dihapus');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  /** Tombol aksi per baris, dipakai di tabel (desktop) dan kartu (HP). */
  const actionsFor = (t: Transaction) => (
    <>
      {t.status !== 'PAID' && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Tandai ${t.invoiceNumber} lunas`}
          title="Tandai lunas"
          onClick={() => markPaid.mutate(t.id)}
        >
          <CheckCircle2 />
        </Button>
      )}
      <ConfirmDelete
        title="Hapus transaksi?"
        description={`Invoice ${t.invoiceNumber} akan dihapus permanen.`}
        onConfirm={() => remove.mutateAsync(t.id)}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${t.invoiceNumber}`}>
            <Trash2 />
          </Button>
        }
      />
    </>
  );

  return (
    <>
      <PageHeader
        title="Transaksi"
        description="Invoice dan status pembayaran pelanggan."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus /> Buat transaksi
          </Button>
        }
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total lunas" value={data?.summary.PAID ?? 0} format={formatRupiahShort} highlight />
        <StatCard label="Menunggu pembayaran" value={data?.summary.PENDING ?? 0} format={formatRupiahShort} />
        <StatCard label="Jatuh tempo" value={data?.summary.OVERDUE ?? 0} format={formatRupiahShort} />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b px-4 pt-4">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Cari invoice atau pelanggan"
          />
          <FilterTabs
            id="filter-status"
            label="Filter status"
            value={status}
            options={[
              { value: '' as const, label: 'Semua' },
              ...Object.entries(TRANSACTION_STATUS).map(([value, s]) => ({
                value: value as TransactionStatus,
                label: s.label,
              })),
            ]}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          />
        </div>

        {error ? (
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : data?.items.length === 0 ? (
          <EmptyState title="Belum ada transaksi" />
        ) : (
          <>
            <MobileList label="Daftar transaksi">
              {data?.items.map((t) => (
                <MobileCard
                  key={t.id}
                  head={
                    <EntityCell
                      name={t.customer?.company ?? t.customer?.name ?? '-'}
                      to={`/customers/${t.customerId}`}
                      sub={`${t.invoiceNumber}${t.description ? ` · ${t.description}` : ''}`}
                    />
                  }
                  actions={actionsFor(t)}
                  fields={[
                    { label: 'Jumlah', value: <MoneyCell value={t.amount} /> },
                    {
                      label: 'Status',
                      value: <StatusBadge status={t.status} />,
                    },
                    {
                      label: 'Jatuh tempo',
                      value: <DueCell date={t.dueDate} paid={t.status === 'PAID'} />,
                    },
                    { label: 'Dibayar', value: <DateCell date={t.paidAt} /> },
                  ]}
                />
              ))}
            </MobileList>
            <div className="hidden md:block">
              <Table>
                <thead>
                  <tr>
                    <Th>Invoice</Th>
                    <Th>Pelanggan</Th>
                    <Th className="text-right">Jumlah</Th>
                    <Th>Status</Th>
                    <Th>Jatuh tempo</Th>
                    <Th>Dibayar</Th>
                    <Th className="w-28">
                      <span className="sr-only">Aksi</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {data?.items.map((t) => (
                    <tr key={t.id} className="group">
                      <Td>
                        <div className="whitespace-nowrap font-semibold tabular-nums">{t.invoiceNumber}</div>
                        <div className="max-w-56 truncate text-xs text-muted-foreground">{t.description ?? '-'}</div>
                      </Td>
                      <Td>
                        <EntityCell
                          name={t.customer?.company ?? t.customer?.name ?? '-'}
                          to={`/customers/${t.customerId}`}
                          sub={t.customer?.company ? t.customer?.name : undefined}
                        />
                      </Td>
                      <Td className="text-right">
                        <MoneyCell value={t.amount} />
                      </Td>
                      <Td>
                        <StatusBadge status={t.status} />
                      </Td>
                      <Td>
                        <DueCell date={t.dueDate} paid={t.status === 'PAID'} />
                      </Td>
                      <Td>
                        <DateCell date={t.paidAt} />
                      </Td>
                      <Td>
                        <RowActions>{actionsFor(t)}</RowActions>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <Pagination page={page} pageSize={10} total={data?.total ?? 0} onChange={setPage} />
          </>
        )}
      </Card>

      <TransactionFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </>
  );
}
