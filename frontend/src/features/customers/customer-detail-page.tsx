import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Building2, Mail, MapPin, Pencil, Phone, Plus, UserRound } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, formatRupiah } from '@/lib/format';
import type { Customer } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, Td, Th } from '@/components/ui/table';
import { ErrorState, StageBadge, StatusBadge } from '@/components/common';
import { CustomerFormDialog } from './customer-form-dialog';
import { ActivityTimeline } from '@/features/activities/activity-timeline';
import { ActivityFormDialog } from '@/features/activities/activity-form-dialog';
import { EntityHistory } from '@/features/audit/entity-history';
import { TransactionFormDialog } from '@/features/transactions/transaction-form-dialog';

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [editOpen, setEditOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [trxOpen, setTrxOpen] = useState(false);
  const key = ['customers', id];

  const { data: c, isLoading, error, refetch } = useQuery({
    queryKey: key,
    queryFn: () => api.get<Customer>(`/customers/${id}`),
  });

  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  if (isLoading || !c) return <Skeleton className="h-96 rounded-xl" />;

  const info: [React.ElementType, string, string][] = [
    [Building2, 'Perusahaan', c.company ?? '-'],
    [Mail, 'Email', c.email ?? '-'],
    [Phone, 'Telepon', c.phone ?? '-'],
    [MapPin, 'Alamat', c.address ?? '-'],
    [UserRound, 'Pemilik', c.owner.name],
  ];

  return (
    <>
      <Link to="/customers" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Kembali ke pelanggan
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight sm:text-[30px]">{c.company ?? c.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pelanggan sejak {formatDate(c.createdAt)} · total lunas{' '}
            <span className="font-semibold text-foreground">{formatRupiah(c.totalPaid)}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil /> Ubah
          </Button>
          <Button onClick={() => setTrxOpen(true)}>
            <Plus /> Buat transaksi
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Informasi</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {info.map(([Icon, label, value]) => (
                <div key={label} className="flex gap-3 text-sm">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Icon className="size-4" /></span>
                  <div>
                    <div className="text-xs text-muted-foreground">{label}</div>
                    <div className="font-medium">{value}</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Riwayat lead</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {c.leads?.length === 0 && <p className="text-sm text-muted-foreground">Tidak ada lead terkait.</p>}
              {c.leads?.map((l) => (
                <Link key={l.id} to={`/leads/${l.id}`} className="flex items-center justify-between gap-2 text-sm hover:text-primary-strong">
                  <span>{formatRupiah(l.value)}</span>
                  <StageBadge stage={l.stage} />
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Transaksi</CardTitle>
            </CardHeader>
            <div className="pt-4">
              {c.transactions?.length === 0 ? (
                <p className="px-5 pb-5 text-sm text-muted-foreground">Belum ada transaksi.</p>
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <Th>Invoice</Th>
                      <Th className="text-right">Jumlah</Th>
                      <Th>Status</Th>
                      <Th>Jatuh tempo</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.transactions?.map((t) => (
                      <tr key={t.id}>
                        <Td>
                          <div className="font-medium">{t.invoiceNumber}</div>
                          <div className="text-xs text-muted-foreground">{t.description}</div>
                        </Td>
                        <Td className="whitespace-nowrap text-right font-medium">{formatRupiah(t.amount)}</Td>
                        <Td>
                          <StatusBadge status={t.status} />
                        </Td>
                        <Td className="whitespace-nowrap text-muted-foreground">{formatDate(t.dueDate)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Riwayat komunikasi</CardTitle>
              <Button size="sm" onClick={() => setActivityOpen(true)}>
                <Plus /> Catat aktivitas
              </Button>
            </CardHeader>
            <CardContent>
              <ActivityTimeline activities={c.activities ?? []} invalidateKey={key} />
            </CardContent>
          </Card>
          <EntityHistory type="CUSTOMER" id={c.id} />
        </div>
      </div>

      <CustomerFormDialog open={editOpen} onOpenChange={setEditOpen} customer={c} />
      <ActivityFormDialog open={activityOpen} onOpenChange={setActivityOpen} customerId={c.id} invalidateKey={key} />
      <TransactionFormDialog open={trxOpen} onOpenChange={setTrxOpen} customerId={c.id} />
    </>
  );
}
