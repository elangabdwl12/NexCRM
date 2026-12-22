import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, clean, forUpdate } from '@/lib/api';
import { LEAD_SOURCES, STAGES } from '@/lib/constants';
import type { Lead, LeadStage } from '@/lib/types';
import { useAuth } from '@/context/auth';
import { useUserOptions } from '@/hooks/use-user-options';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';

const schema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(100),
  company: z.string().trim().max(100),
  email: z.union([z.literal(''), z.string().trim().email('Format email tidak valid')]),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[0-9+\-\s()]*$/, 'Nomor telepon hanya boleh angka, spasi, +, -, ( )'),
  source: z.string(),
  value: z.coerce.number({ message: 'Nilai harus berupa angka' }).min(0, 'Nilai tidak boleh negatif').max(10_000_000_000, 'Nilai maksimal Rp 10 miliar'),
  stage: z.enum(['NEW', 'CONTACTED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST']),
  notes: z.string().max(2000),
  ownerId: z.string(),
});
type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;

/** Dialog untuk menambah lead baru atau mengubah lead yang ada. */
export function LeadFormDialog({
  open,
  onOpenChange,
  lead,
  defaultStage = 'NEW',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead?: Lead | null;
  defaultStage?: LeadStage;
}) {
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const { data: users } = useUserOptions();
  const isEdit = !!lead;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, FormValues>({ resolver: zodResolver(schema) });

  // Isi ulang form setiap kali dialog dibuka.
  useEffect(() => {
    if (open) {
      reset({
        name: lead?.name ?? '',
        company: lead?.company ?? '',
        email: lead?.email ?? '',
        phone: lead?.phone ?? '',
        source: lead?.source ?? '',
        value: lead?.value ?? 0,
        stage: lead?.stage ?? defaultStage,
        notes: lead?.notes ?? '',
        ownerId: lead?.ownerId ?? '',
      });
    }
  }, [open, lead, defaultStage, reset]);

  // useMutation: kirim perubahan ke API, lalu perbarui cache yang terkait.
  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      return isEdit ? api.patch<Lead>(`/leads/${lead!.id}`, forUpdate(values)) : api.post<Lead>('/leads', clean(values));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success(isEdit ? 'Lead diperbarui' : 'Lead ditambahkan');
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={isEdit ? 'Ubah lead' : 'Tambah lead'}
        description="Calon pembeli yang sedang diprospek."
        className="max-w-xl"
      >
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="Nama kontak *" htmlFor="lead-name" error={errors.name?.message}>
            <Input id="lead-name" aria-invalid={!!errors.name} {...register('name')} />
          </Field>
          <Field label="Perusahaan" htmlFor="lead-company" error={errors.company?.message}>
            <Input id="lead-company" {...register('company')} />
          </Field>
          <Field label="Email" htmlFor="lead-email" error={errors.email?.message}>
            <Input id="lead-email" type="email" aria-invalid={!!errors.email} {...register('email')} />
          </Field>
          <Field label="Telepon" htmlFor="lead-phone" error={errors.phone?.message}>
            <Input id="lead-phone" type="tel" aria-invalid={!!errors.phone} {...register('phone')} />
          </Field>
          <Field label="Perkiraan nilai (Rp)" htmlFor="lead-value" error={errors.value?.message}>
            <Input id="lead-value" type="number" min={0} step={100000} aria-invalid={!!errors.value} {...register('value')} />
          </Field>
          <Field label="Sumber" htmlFor="lead-source">
            <Select id="lead-source" {...register('source')}>
              <option value="">Pilih sumber</option>
              {LEAD_SOURCES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label="Tahap" htmlFor="lead-stage">
            <Select id="lead-stage" {...register('stage')}>
              {STAGES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Field>
          {hasRole('ADMIN', 'MANAGER') && (
            <Field label="Pemilik" htmlFor="lead-owner">
              <Select id="lead-owner" {...register('ownerId')}>
                <option value="">Saya sendiri</option>
                {users?.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Catatan" htmlFor="lead-notes" className="sm:col-span-2">
            <Textarea id="lead-notes" {...register('notes')} />
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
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
