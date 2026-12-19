import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { ROLES } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import type { User } from '@/lib/types';
import { useAuth } from '@/context/auth';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { PageHeader } from '@/components/common';

const profileSchema = z.object({ name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(100) });

/** Aturan sama dengan backend: minimal 8 karakter, ada huruf dan angka. */
export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Password lama wajib diisi'),
    newPassword: z
      .string()
      .min(8, 'Password minimal 8 karakter')
      .regex(/[A-Za-z]/, 'Password harus mengandung huruf')
      .regex(/\d/, 'Password harus mengandung angka'),
    confirmPassword: z.string(),
  })
  // refine = validasi yang melibatkan lebih dari satu kolom
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi password tidak sama',
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Password baru harus berbeda dari password lama',
  });

export function ProfilePage() {
  const { user, setUser } = useAuth();

  const profileForm = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema) });
  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (user) profileForm.reset({ name: user.name });
  }, [user, profileForm]);

  const saveProfile = useMutation({
    mutationFn: (v: { name: string }) => api.patch<User>('/auth/profile', v),
    onSuccess: (updated) => {
      setUser(updated); // nama di topbar langsung ikut berubah
      toast.success('Profil disimpan');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const changePassword = useMutation({
    mutationFn: (v: z.infer<typeof passwordSchema>) =>
      api.patch('/auth/password', { currentPassword: v.currentPassword, newPassword: v.newPassword }),
    onSuccess: () => {
      passwordForm.reset();
      toast.success('Password diganti. Sesi di perangkat lain otomatis keluar.');
    },
    onError: (e: Error) => passwordForm.setError('currentPassword', { message: e.message }),
  });

  if (!user) return null;
  const pe = passwordForm.formState.errors;

  return (
    <>
      <PageHeader title="Profil saya" description="Kelola nama dan password akun Anda." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-fit">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <Avatar name={user.name} className="size-16 text-lg" />
            <div>
              <p className="text-lg font-semibold">{user.name}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-strong">{ROLES[user.role]}</span>
            {user.createdAt && <p className="text-xs text-muted-foreground">Bergabung {formatDate(user.createdAt)}</p>}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Informasi akun</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={profileForm.handleSubmit((v) => saveProfile.mutate(v))}
                className="grid gap-4 sm:grid-cols-2"
                noValidate
              >
                <Field label="Nama" htmlFor="p-name" error={profileForm.formState.errors.name?.message}>
                  <Input id="p-name" aria-invalid={!!profileForm.formState.errors.name} {...profileForm.register('name')} />
                </Field>
                <Field label="Email" htmlFor="p-email">
                  <Input id="p-email" value={user.email} disabled readOnly />
                </Field>
                <p className="text-xs text-muted-foreground sm:col-span-2">Email dan role hanya bisa diubah oleh Admin.</p>
                <div className="sm:col-span-2">
                  <Button type="submit" loading={saveProfile.isPending}>
                    Simpan profil
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ganti password</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={passwordForm.handleSubmit((v) => changePassword.mutate(v))}
                className="flex max-w-md flex-col gap-4"
                noValidate
              >
                <Field label="Password lama" htmlFor="p-current" error={pe.currentPassword?.message}>
                  <Input
                    id="p-current"
                    type="password"
                    autoComplete="current-password"
                    aria-invalid={!!pe.currentPassword}
                    {...passwordForm.register('currentPassword')}
                  />
                </Field>
                <Field label="Password baru" htmlFor="p-new" error={pe.newPassword?.message}>
                  <Input
                    id="p-new"
                    type="password"
                    autoComplete="new-password"
                    aria-invalid={!!pe.newPassword}
                    {...passwordForm.register('newPassword')}
                  />
                </Field>
                <Field label="Ulangi password baru" htmlFor="p-confirm" error={pe.confirmPassword?.message}>
                  <Input
                    id="p-confirm"
                    type="password"
                    autoComplete="new-password"
                    aria-invalid={!!pe.confirmPassword}
                    {...passwordForm.register('confirmPassword')}
                  />
                </Field>
                <p className="text-xs text-muted-foreground">Minimal 8 karakter, mengandung huruf dan angka.</p>
                <div>
                  <Button type="submit" loading={changePassword.isPending}>
                    Ganti password
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
