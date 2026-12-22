import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, clean } from '@/lib/api';
import { TRANSACTION_STATUS } from '@/lib/constants';
import { toDateInput } from '@/lib/format';
import type { Customer, Paginated, TransactionStatus } from '@/lib/types';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/input';

const schema = z.object({
  customerId: z.string().min(1, 'Pilih pelanggan'),
  amount: z.coerce.number({ message: 'Jumlah harus berupa angka' }).min(1, 'Jumlah minimal Rp 1').max(10_000_000_000, 'Jumlah maksimal Rp 10 miliar'),
  dueDate: z.string().min(1, 'Tanggal jatuh tempo wajib diisi'),
  description: z.string().max(300),
  status: z.enum(['PENDING', 'PAID', 'OVERDUE']),
});
type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;

export function TransactionFormDialog({
  open,
  onOpenChange,
  customerId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  customerId?: string;
}) {
  const queryClient = useQueryClient();
  const { data: customers } = useQuery({
    queryKey: ['customers', 'options'],
    queryFn: () => api.get<Paginated<Customer>>('/customers', { pageSize: 100 }),
    enabled: open && !customerId,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      const due = new Date();
      due.setDate(due.getDate() + 14); // default jatuh tempo 14 hari
      reset({ customerId: customerId ?? '', amount: '', dueDate: toDateInput(due), description: '', status: 'PENDING' });
    }
  }, [open, customerId, reset]);

  const mutation = useMutation({
    mutationFn: (v: FormValues) => api.post('/transactions', { ...clean(v), dueDate: new Date(v.dueDate).toISOString() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Transaksi dibuat');
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Buat transaksi" description="Nomor invoice dibuat otomatis.">
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="flex flex-col gap-4" noValidate>
          {!customerId && (
            <Field label="Pelanggan *" htmlFor="t-customer" error={errors.customerId?.message}>
              <Select id="t-customer" aria-invalid={!!errors.customerId} {...register('customerId')}>
                <option value="">Pilih pelanggan</option>
                {customers?.items.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company ?? c.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Jumlah (Rp) *" htmlFor="t-amount" error={errors.amount?.message}>
              <Input id="t-amount" type="number" min={1} step={100000} aria-invalid={!!errors.amount} {...register('amount')} />
            </Field>
            <Field label="Jatuh tempo *" htmlFor="t-due" error={errors.dueDate?.message}>
              <Input id="t-due" type="date" {...register('dueDate')} />
            </Field>
          </div>
          <Field label="Status" htmlFor="t-status">
            <Select id="t-status" {...register('status')}>
              {(Object.keys(TRANSACTION_STATUS) as TransactionStatus[]).map((s) => (
                <option key={s} value={s}>
                  {TRANSACTION_STATUS[s].label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Keterangan" htmlFor="t-desc">
            <Input id="t-desc" placeholder="Contoh: Lisensi software tahunan" {...register('description')} />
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
