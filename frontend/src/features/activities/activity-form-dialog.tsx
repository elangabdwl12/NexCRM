import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, clean } from '@/lib/api';
import { ACTIVITY_TYPES } from '@/lib/constants';
import { toDateInput } from '@/lib/format';
import type { ActivityType, Lead, Paginated } from '@/lib/types';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';

const schema = z.object({
  type: z.enum(['CALL', 'EMAIL', 'MEETING', 'NOTE']),
  subject: z.string().trim().min(2, 'Judul minimal 2 karakter').max(150),
  description: z.string().max(2000),
  date: z.string().min(1, 'Tanggal wajib diisi'),
  leadId: z.string(),
});
type FormValues = z.infer<typeof schema>;

/**
 * Form catat aktivitas. Jika dibuka dari detail lead/pelanggan,
 * leadId/customerId sudah terisi. Jika dari halaman Aktivitas, user memilih lead.
 */
export function ActivityFormDialog({
  open,
  onOpenChange,
  leadId,
  customerId,
  invalidateKey,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  leadId?: string;
  customerId?: string;
  invalidateKey?: unknown[];
}) {
  const queryClient = useQueryClient();
  const needsLead = !leadId && !customerId;

  const { data: leads } = useQuery({
    queryKey: ['leads', 'all-options'],
    queryFn: () => api.get<Paginated<Lead>>('/leads', { pageSize: 100 }),
    enabled: open && needsLead,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) reset({ type: 'CALL', subject: '', description: '', date: toDateInput(new Date()), leadId: '' });
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: (v: FormValues) =>
      api.post('/activities', {
        ...clean({ subject: v.subject, description: v.description }),
        type: v.type,
        date: new Date(`${v.date}T${new Date().toTimeString().slice(0, 8)}`).toISOString(),
        leadId: leadId ?? (v.leadId || undefined),
        customerId,
      }),
    onSuccess: () => {
      if (invalidateKey) queryClient.invalidateQueries({ queryKey: invalidateKey });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Aktivitas dicatat');
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const onSubmit = (v: FormValues) => {
    if (needsLead && !v.leadId) return setError('leadId', { message: 'Pilih lead terkait' });
    mutation.mutate(v);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Catat aktivitas" description="Telepon, email, meeting, atau catatan dengan klien.">
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          {needsLead && (
            <Field label="Lead terkait *" htmlFor="act-lead" error={errors.leadId?.message}>
              <Select id="act-lead" aria-invalid={!!errors.leadId} {...register('leadId')}>
                <option value="">Pilih lead</option>
                {leads?.items.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                    {l.company ? ` · ${l.company}` : ''}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Jenis" htmlFor="act-type">
              <Select id="act-type" {...register('type')}>
                {(Object.keys(ACTIVITY_TYPES) as ActivityType[]).map((t) => (
                  <option key={t} value={t}>
                    {ACTIVITY_TYPES[t]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tanggal" htmlFor="act-date" error={errors.date?.message}>
              <Input id="act-date" type="date" {...register('date')} />
            </Field>
          </div>
          <Field label="Judul *" htmlFor="act-subject" error={errors.subject?.message}>
            <Input id="act-subject" placeholder="Contoh: Follow-up penawaran" aria-invalid={!!errors.subject} {...register('subject')} />
          </Field>
          <Field label="Catatan" htmlFor="act-desc">
            <Textarea id="act-desc" placeholder="Hasil pembicaraan, langkah berikutnya..." {...register('description')} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              Simpan
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
