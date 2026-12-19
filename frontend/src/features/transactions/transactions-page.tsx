import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { TRANSACTION_STATUS } from '@/lib/constants';
import { formatDate, formatRupiah, formatRupiahShort } from '@/lib/format';
import type { Paginated, Transaction, TransactionStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, Td, Th } from '@/components/ui/table';
import { ConfirmDelete, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, StatusBadge } from '@/components/common';
import { StatCard } from '@/components/stat-card';
import { TransactionFormDialog } from './transaction-form-dialog';

type Response = Paginated<Transaction> & { summary: Record<TransactionStatus, number> };

export function TransactionsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TransactionStatus | ''>('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const debounced = useDebounce(search);
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['transactions', { search: debounced, status, page }],
    queryFn: () => api.get<Response>('/transactions', { search: debounced, status, page, pageSize: 10 }),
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
          <div className="flex gap-1 overflow-x-auto text-sm [scrollbar-width:none]" role="tablist" aria-label="Filter status">
            {[{ value: '' as const, label: 'Semua' }, ...Object.entries(TRANSACTION_STATUS).map(([value, s]) => ({ value: value as TransactionStatus, label: s.label }))].map((s) => (
              <button
                key={s.value}
                role="tab"
                aria-selected={status === s.value}
                onClick={() => {
                  setStatus(s.value);
                  setPage(1);
                }}
                className={cn(
                  'whitespace-nowrap border-b-2 px-3 py-2.5',
                  status === s.value ? 'border-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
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
                  <tr key={t.id} className="hover:bg-muted/40">
                    <Td>
                      <div className="font-medium">{t.invoiceNumber}</div>
                      <div className="text-xs text-muted-foreground">{t.description ?? '-'}</div>
                    </Td>
                    <Td>
                      <Link to={`/customers/${t.customerId}`} className="hover:text-primary-strong hover:underline">
                        {t.customer?.company ?? t.customer?.name}
                      </Link>
                    </Td>
                    <Td className="whitespace-nowrap text-right font-medium">{formatRupiah(t.amount)}</Td>
                    <Td>
                      <StatusBadge status={t.status} />
                    </Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{formatDate(t.dueDate)}</Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{t.paidAt ? formatDate(t.paidAt) : '-'}</Td>
                    <Td>
                      <div className="flex justify-end gap-1">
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
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={10} total={data?.total ?? 0} onChange={setPage} />
          </>
        )}
      </Card>

      <TransactionFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </>
  );
}
