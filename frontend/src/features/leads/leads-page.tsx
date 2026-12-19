import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { STAGES } from '@/lib/constants';
import { formatDate, formatRupiah } from '@/lib/format';
import type { Lead, LeadStage, Paginated } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/auth';
import { useDebounce } from '@/hooks/use-debounce';
import { useUserOptions } from '@/hooks/use-user-options';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, Td, Th } from '@/components/ui/table';
import { ConfirmDelete, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, StageBadge } from '@/components/common';
import { LeadFormDialog } from './lead-form-dialog';

export function LeadsPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [stage, setStage] = useState<LeadStage | ''>('');
  const [ownerId, setOwnerId] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);

  const { hasRole } = useAuth();
  const { data: users } = useUserOptions();
  const queryClient = useQueryClient();
  const debouncedSearch = useDebounce(search);

  // Kunci query berisi filter: setiap filter berubah, data diambil ulang otomatis.
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['leads', { search: debouncedSearch, stage, ownerId, page }],
    queryFn: () => api.get<Paginated<Lead>>('/leads', { search: debouncedSearch, stage, ownerId, page, pageSize: 10 }),
    placeholderData: keepPreviousData, // data lama tetap tampil saat pindah halaman
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/leads/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Lead dihapus');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateSearch = (v: string) => {
    setSearch(v);
    setPage(1);
    setParams(v ? { search: v } : {}, { replace: true });
  };

  return (
    <>
      <PageHeader
        title="Leads"
        description="Calon pembeli yang sedang diprospek tim sales."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus /> Tambah lead
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b px-4 pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <SearchInput value={search} onChange={updateSearch} placeholder="Cari nama, perusahaan, email" />
            {hasRole('ADMIN', 'MANAGER') && (
              <Select
                value={ownerId}
                onChange={(e) => {
                  setOwnerId(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter pemilik"
                className="w-full sm:w-48"
              >
                <option value="">Semua sales</option>
                {users?.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
            )}
          </div>
          <div className="flex gap-1 overflow-x-auto text-sm [scrollbar-width:none]" role="tablist" aria-label="Filter tahap">
            {[{ value: '' as const, label: 'Semua' }, ...STAGES].map((s) => (
              <button
                key={s.value}
                role="tab"
                aria-selected={stage === s.value}
                onClick={() => {
                  setStage(s.value);
                  setPage(1);
                }}
                className={cn(
                  'whitespace-nowrap border-b-2 px-3 py-2.5',
                  stage === s.value
                    ? 'border-primary font-medium text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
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
          <EmptyState
            title="Belum ada lead"
            description={search || stage ? 'Tidak ada lead yang cocok dengan filter.' : 'Tambahkan lead pertama Anda.'}
          />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Nama</Th>
                  <Th>Tahap</Th>
                  <Th className="text-right">Nilai</Th>
                  <Th>Sumber</Th>
                  <Th>Pemilik</Th>
                  <Th>Dibuat</Th>
                  <Th className="w-24">
                    <span className="sr-only">Aksi</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((lead) => (
                  <tr key={lead.id} className="hover:bg-muted/40">
                    <Td>
                      <Link to={`/leads/${lead.id}`} className="block min-w-40 font-medium hover:text-primary-strong hover:underline">
                        {lead.name}
                      </Link>
                      <div className="text-xs text-muted-foreground">{lead.company ?? lead.email ?? '-'}</div>
                    </Td>
                    <Td>
                      <StageBadge stage={lead.stage} />
                    </Td>
                    <Td className="whitespace-nowrap text-right font-medium">{formatRupiah(lead.value)}</Td>
                    <Td className="text-muted-foreground">{lead.source ?? '-'}</Td>
                    <Td>
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <Avatar name={lead.owner.name} />
                        {lead.owner.name}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{formatDate(lead.createdAt)}</Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Ubah ${lead.name}`}
                          onClick={() => {
                            setEditing(lead);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil />
                        </Button>
                        <ConfirmDelete
                          title="Hapus lead?"
                          description={`Lead "${lead.name}" beserta riwayat aktivitasnya akan dihapus permanen.`}
                          onConfirm={() => remove.mutateAsync(lead.id)}
                          trigger={
                            <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${lead.name}`}>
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

      <LeadFormDialog open={formOpen} onOpenChange={setFormOpen} lead={editing} />
    </>
  );
}
