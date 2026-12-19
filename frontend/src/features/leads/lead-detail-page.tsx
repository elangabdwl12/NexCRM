import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Building2, Mail, Pencil, Phone, Plus, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { STAGES } from '@/lib/constants';
import { formatDate, formatRupiah } from '@/lib/format';
import type { Lead, LeadStage } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState, StageBadge } from '@/components/common';
import { LeadFormDialog } from './lead-form-dialog';
import { ActivityTimeline } from '@/features/activities/activity-timeline';
import { ActivityFormDialog } from '@/features/activities/activity-form-dialog';
import { EntityHistory } from '@/features/audit/entity-history';

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const key = ['leads', id];

  const { data: lead, isLoading, error, refetch } = useQuery({
    queryKey: key,
    queryFn: () => api.get<Lead>(`/leads/${id}`),
  });

  const stageMutation = useMutation({
    mutationFn: (stage: LeadStage) => api.patch<Lead>(`/leads/${id}/stage`, { stage }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success(
        updated.stage === 'WON' ? 'Deal! Lead otomatis menjadi pelanggan.' : 'Tahap lead diperbarui',
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  if (isLoading || !lead) return <Skeleton className="h-96 rounded-xl" />;

  const info: [React.ElementType, string, React.ReactNode][] = [
    [Building2, 'Perusahaan', lead.company ?? '-'],
    [Mail, 'Email', lead.email ? <a href={`mailto:${lead.email}`} className="text-primary-strong hover:underline">{lead.email}</a> : '-'],
    [Phone, 'Telepon', lead.phone ?? '-'],
    [UserRound, 'Pemilik', lead.owner.name],
  ];

  return (
    <>
      <Link to="/leads" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Kembali ke leads
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[26px] font-extrabold tracking-tight sm:text-[30px]">{lead.name}</h1>
            <StageBadge stage={lead.stage} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatRupiah(lead.value)} · sumber {lead.source ?? '-'} · dibuat {formatDate(lead.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={lead.stage}
            onChange={(e) => stageMutation.mutate(e.target.value as LeadStage)}
            disabled={stageMutation.isPending}
            aria-label="Ubah tahap"
            className="w-40"
          >
            {STAGES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil /> Ubah
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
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
            {lead.notes && (
              <div className="rounded-lg bg-muted p-3 text-sm">
                <div className="mb-1 text-xs text-muted-foreground">Catatan</div>
                {lead.notes}
              </div>
            )}
            {lead.customer && (
              <Link
                to={`/customers/${lead.customer.id}`}
                className="rounded-lg border border-dashed p-3 text-sm font-medium text-primary-strong hover:bg-primary-soft"
              >
                Lihat sebagai pelanggan →
              </Link>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Riwayat komunikasi</CardTitle>
            <Button size="sm" onClick={() => setActivityOpen(true)}>
              <Plus /> Catat aktivitas
            </Button>
          </CardHeader>
          <CardContent>
            <ActivityTimeline activities={lead.activities ?? []} invalidateKey={key} />
          </CardContent>
        </Card>
        <div className="lg:col-span-3">
          <EntityHistory type="LEAD" id={lead.id} />
        </div>
      </div>

      <LeadFormDialog open={editOpen} onOpenChange={setEditOpen} lead={lead} />
      <ActivityFormDialog
        open={activityOpen}
        onOpenChange={setActivityOpen}
        leadId={lead.id}
        customerId={lead.customerId ?? undefined}
        invalidateKey={key}
      />
    </>
  );
}
