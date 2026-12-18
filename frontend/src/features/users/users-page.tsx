import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { ROLES } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import type { Role, User } from '@/lib/types';
import { useAuth } from '@/context/auth';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, Td, Th } from '@/components/ui/table';
import { ErrorState, PageHeader } from '@/components/common';

/** Halaman pengguna: Manajer hanya melihat, Admin bisa menambah dan mengubah. */
export function UsersPage() {
  const { user: me, hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const [formOpen, setFormOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get<User[]>('/users'),
    enabled: hasRole('ADMIN', 'MANAGER'),
  });

  const update = useMutation({
    mutationFn: ({ id, ...body }: { id: string; role?: Role; isActive?: boolean }) => api.patch(`/users/${id}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Pengguna diperbarui');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!hasRole('ADMIN', 'MANAGER')) return <Navigate to="/" replace />;

  return (
    <>
      <PageHeader
        title="Pengguna"
        description={isAdmin ? 'Kelola akun dan hak akses tim.' : 'Daftar anggota tim (hanya Admin yang dapat mengubah).'}
        actions={
          isAdmin && (
            <Button onClick={() => setFormOpen(true)}>
              <Plus /> Tambah pengguna
            </Button>
          )
        }
      />
      <Card>
        {error ? (
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Nama</Th>
                <Th>Role</Th>
                <Th>Lead</Th>
                <Th>Pelanggan</Th>
                <Th>Status</Th>
                <Th>Bergabung</Th>
              </tr>
            </thead>
            <tbody>
              {data?.map((u) => {
                const self = u.id === me?.id;
                return (
                  <tr key={u.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} className="size-8" />
                        <div>
                          <div className="font-medium">
                            {u.name} {self && <span className="text-xs text-muted-foreground">(Anda)</span>}
                          </div>
                          <div className="text-xs text-muted-foreground">{u.email}</div>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      {isAdmin && !self ? (
                        <Select
                          value={u.role}
                          onChange={(e) => update.mutate({ id: u.id, role: e.target.value as Role })}
                          aria-label={`Role ${u.name}`}
                          className="h-8 w-32"
                        >
                          {(Object.keys(ROLES) as Role[]).map((r) => (
                            <option key={r} value={r}>
                              {ROLES[r]}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <Badge>{ROLES[u.role]}</Badge>
                      )}
                    </Td>
                    <Td className="text-muted-foreground">{u._count?.leads ?? 0}</Td>
                    <Td className="text-muted-foreground">{u._count?.customers ?? 0}</Td>
                    <Td>
                      {isAdmin && !self ? (
                        <Button
                          variant={u.isActive ? 'outline' : 'danger'}
                          size="sm"
                          onClick={() => update.mutate({ id: u.id, isActive: !u.isActive })}
                        >
                          {u.isActive ? 'Aktif' : 'Nonaktif'}
                        </Button>
                      ) : (
                        <Badge className={u.isActive ? 'bg-[#E3F6EC] text-[#0F6B3F]' : ''}>{u.isActive ? 'Aktif' : 'Nonaktif'}</Badge>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{u.createdAt ? formatDate(u.createdAt) : '-'}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
      {isAdmin && <UserFormDialog open={formOpen} onOpenChange={setFormOpen} />}
    </>
  );
}

const schema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter'),
  email: z.string().trim().email('Format email tidak valid'),
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter')
    .regex(/[A-Za-z]/, 'Password harus mengandung huruf')
    .regex(/\d/, 'Password harus mengandung angka'),
  role: z.enum(['ADMIN', 'MANAGER', 'SALES']),
});
type FormValues = z.infer<typeof schema>;

function UserFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) reset({ name: '', email: '', password: '', role: 'SALES' });
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: (v: FormValues) => api.post('/users', v),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Pengguna ditambahkan');
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Tambah pengguna">
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="flex flex-col gap-4" noValidate>
          <Field label="Nama *" htmlFor="u-name" error={errors.name?.message}>
            <Input id="u-name" aria-invalid={!!errors.name} {...register('name')} />
          </Field>
          <Field label="Email *" htmlFor="u-email" error={errors.email?.message}>
            <Input id="u-email" type="email" aria-invalid={!!errors.email} {...register('email')} />
          </Field>
          <Field label="Password awal *" htmlFor="u-password" error={errors.password?.message}>
            <Input id="u-password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register('password')} />
          </Field>
          <Field label="Role" htmlFor="u-role">
            <Select id="u-role" {...register('role')}>
              {(Object.keys(ROLES) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLES[r]}
                </option>
              ))}
            </Select>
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
