import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import type { Customer, Paginated } from '@/lib/types';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, Td, Th } from '@/components/ui/table';
import { CountPill, DateCell, EntityCell, MobileCard, MobileList, MoneyCell, PersonCell, RowActions } from '@/components/table-cells';
import { ConfirmDelete, EmptyState, ErrorState, PageHeader, Pagination, SearchInput } from '@/components/common';
import { CustomerFormDialog } from './customer-form-dialog';

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const debounced = useDebounce(search);
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['customers', { search: debounced, page }],
    queryFn: () =>
      api.get<Paginated<Customer>>('/customers', {
        search: debounced,
        page,
        pageSize: 10,
      }),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/customers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Pelanggan dihapus');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  /** Tombol aksi per baris, dipakai di tabel (desktop) dan kartu (HP). */
  const actionsFor = (c: Customer) => (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Ubah ${c.name}`}
        onClick={() => {
          setEditing(c);
          setFormOpen(true);
        }}
      >
        <Pencil />
      </Button>
      <ConfirmDelete
        title="Hapus pelanggan?"
        description={`Pelanggan "${c.company ?? c.name}" beserta transaksi dan aktivitasnya akan dihapus permanen.`}
        onConfirm={() => remove.mutateAsync(c.id)}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${c.name}`}>
            <Trash2 />
          </Button>
        }
      />
    </>
  );

  return (
    <>
      <PageHeader
        title="Pelanggan"
        description="Klien yang sudah melakukan transaksi."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus /> Tambah pelanggan
          </Button>
        }
      />
      <Card>
        <div className="border-b p-4">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Cari nama, perusahaan, email"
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
          <EmptyState title="Belum ada pelanggan" description="Pelanggan otomatis dibuat saat lead berstatus Deal." />
        ) : (
          <>
            <MobileList label="Daftar pelanggan">
              {data?.items.map((c) => (
                <MobileCard
                  key={c.id}
                  head={<EntityCell name={c.company ?? c.name} to={`/customers/${c.id}`} sub={c.company ? c.name : undefined} />}
                  actions={actionsFor(c)}
                  fields={[
                    {
                      label: 'Total lunas',
                      value: <MoneyCell value={c.totalPaid} muted />,
                    },
                    {
                      label: 'Transaksi',
                      value: <CountPill value={c._count?.transactions ?? 0} />,
                    },
                    {
                      label: 'Kontak',
                      value: <span className="block truncate">{c.email ?? c.phone ?? '-'}</span>,
                      wide: true,
                    },
                    {
                      label: 'Pemilik',
                      value: <PersonCell name={c.owner.name} />,
                    },
                    { label: 'Sejak', value: <DateCell date={c.createdAt} /> },
                  ]}
                />
              ))}
            </MobileList>
            <div className="hidden md:block">
              <Table>
                <thead>
                  <tr>
                    <Th>Pelanggan</Th>
                    <Th>Kontak</Th>
                    <Th className="text-right">Total lunas</Th>
                    <Th className="text-center">Transaksi</Th>
                    <Th>Pemilik</Th>
                    <Th>Sejak</Th>
                    <Th className="w-24">
                      <span className="sr-only">Aksi</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {data?.items.map((c) => (
                    <tr key={c.id} className="group">
                      <Td>
                        <EntityCell name={c.company ?? c.name} to={`/customers/${c.id}`} sub={c.company ? c.name : undefined} />
                      </Td>
                      <Td>
                        <div className="font-medium">{c.email ?? '-'}</div>
                        <div className="text-xs text-muted-foreground tabular-nums">{c.phone}</div>
                      </Td>
                      <Td className="text-right">
                        <MoneyCell value={c.totalPaid} muted />
                      </Td>
                      <Td className="text-center">
                        <CountPill value={c._count?.transactions ?? 0} />
                      </Td>
                      <Td>
                        <PersonCell name={c.owner.name} />
                      </Td>
                      <Td>
                        <DateCell date={c.createdAt} />
                      </Td>
                      <Td>
                        <RowActions>{actionsFor(c)}</RowActions>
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
      <CustomerFormDialog open={formOpen} onOpenChange={setFormOpen} customer={editing} />
    </>
  );
}
