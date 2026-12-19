import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, clean, forUpdate } from '@/lib/api';
import type { Customer } from '@/lib/types';
import { useAuth } from '@/context/auth';
import { useUserOptions } from '@/hooks/use-user-options';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';

const schema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(100),
  company: z.string().trim().max(100),
  email: z.union([z.literal(''), z.string().trim().email('Format email tidak valid')]),
  phone: z.string().trim().max(30).regex(/^[0-9+\-\s()]*$/, 'Nomor telepon tidak valid'),
  address: z.string().trim().max(300),
  ownerId: z.string(),
});
type FormValues = z.infer<typeof schema>;

export function CustomerFormDialog({
  open,
  onOpenChange,
  customer,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  customer?: Customer | null;
}) {
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const { data: users } = useUserOptions();
  const isEdit = !!customer;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open)
      reset({
        name: customer?.name ?? '',
        company: customer?.company ?? '',
        email: customer?.email ?? '',
        phone: customer?.phone ?? '',
        address: customer?.address ?? '',
        ownerId: customer?.ownerId ?? '',
      });
  }, [open, customer, reset]);

  const mutation = useMutation({
    mutationFn: (v: FormValues) =>
      isEdit ? api.patch(`/customers/${customer!.id}`, forUpdate(v)) : api.post('/customers', clean(v)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(isEdit ? 'Pelanggan diperbarui' : 'Pelanggan ditambahkan');
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={isEdit ? 'Ubah pelanggan' : 'Tambah pelanggan'} className="max-w-xl">
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="Nama kontak *" htmlFor="c-name" error={errors.name?.message}>
            <Input id="c-name" aria-invalid={!!errors.name} {...register('name')} />
          </Field>
          <Field label="Perusahaan" htmlFor="c-company">
            <Input id="c-company" {...register('company')} />
          </Field>
          <Field label="Email" htmlFor="c-email" error={errors.email?.message}>
            <Input id="c-email" type="email" aria-invalid={!!errors.email} {...register('email')} />
          </Field>
          <Field label="Telepon" htmlFor="c-phone" error={errors.phone?.message}>
            <Input id="c-phone" type="tel" aria-invalid={!!errors.phone} {...register('phone')} />
          </Field>
          {hasRole('ADMIN', 'MANAGER') && (
            <Field label="Pemilik" htmlFor="c-owner" className="sm:col-span-2">
              <Select id="c-owner" {...register('ownerId')}>
                <option value="">Saya sendiri</option>
                {users?.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Alamat" htmlFor="c-address" className="sm:col-span-2">
            <Textarea id="c-address" {...register('address')} />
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
