import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatDate, formatRupiah } from '@/lib/format';
import type { Customer, Paginated } from '@/lib/types';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, Td, Th } from '@/components/ui/table';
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
    queryFn: () => api.get<Paginated<Customer>>('/customers', { search: debounced, page, pageSize: 10 }),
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
            <Table>
              <thead>
                <tr>
                  <Th>Pelanggan</Th>
                  <Th>Kontak</Th>
                  <Th className="text-right">Total lunas</Th>
                  <Th>Transaksi</Th>
                  <Th>Pemilik</Th>
                  <Th>Sejak</Th>
                  <Th className="w-24">
                    <span className="sr-only">Aksi</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/40">
                    <Td>
                      <Link to={`/customers/${c.id}`} className="block min-w-40 font-medium hover:text-primary-strong hover:underline">
                        {c.company ?? c.name}
                      </Link>
                      {c.company && <div className="text-xs text-muted-foreground">{c.name}</div>}
                    </Td>
                    <Td className="text-muted-foreground">
                      <div>{c.email ?? '-'}</div>
                      <div className="text-xs">{c.phone}</div>
                    </Td>
                    <Td className="whitespace-nowrap text-right font-medium">{formatRupiah(c.totalPaid)}</Td>
                    <Td className="text-muted-foreground">{c._count?.transactions ?? 0}</Td>
                    <Td>
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <Avatar name={c.owner.name} />
                        {c.owner.name}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{formatDate(c.createdAt)}</Td>
                    <Td>
                      <div className="flex justify-end gap-1">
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
      <CustomerFormDialog open={formOpen} onOpenChange={setFormOpen} customer={editing} />
    </>
  );
}
