import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/context/auth';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';

/**
 * Skema validasi form dengan Zod.
 * react-hook-form memakai skema ini untuk menampilkan pesan error
 * SEBELUM data dikirim ke server (backend tetap memvalidasi ulang).
 */
const schema = z.object({
  email: z.string().min(1, 'Email wajib diisi').email('Format email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
});
type FormValues = z.infer<typeof schema>;

const DEMO = [
  { label: 'Admin', email: 'admin@nexcrm.id' },
  { label: 'Manajer', email: 'manajer@nexcrm.id' },
  { label: 'Sales', email: 'andi@nexcrm.id' },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (values: FormValues) => {
    setServerError('');
    try {
      await login(values.email, values.password);
      navigate((location.state as { from?: string })?.from ?? '/', { replace: true });
    } catch (e) {
      setServerError((e as Error).message);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground">N</div>
            <span className="text-lg font-bold">NexCRM</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Masuk ke akun Anda</h1>
          <p className="mt-1 text-sm text-muted-foreground">Kelola pelanggan, prospek, dan penjualan tim Anda.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 flex flex-col gap-4" noValidate>
            {serverError && (
              <div role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger">
                {serverError}
              </div>
            )}
            <Field label="Email" htmlFor="email" error={errors.email?.message}>
              <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} />
            </Field>
            <Field label="Password" htmlFor="password" error={errors.password?.message}>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
            </Field>
            <Button type="submit" loading={isSubmitting} className="mt-2 w-full">
              Masuk
            </Button>
          </form>

          <div className="mt-8 rounded-lg border border-dashed p-4">
            <p className="text-[13px] font-semibold">Akun demo (password: password123)</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {DEMO.map((d) => (
                <Button
                  key={d.email}
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setValue('email', d.email);
                    setValue('password', 'password123');
                  }}
                >
                  {d.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <p className="text-sm font-semibold opacity-80">CRM untuk tim penjualan</p>
        <div>
          <p className="max-w-md text-3xl font-bold leading-tight tracking-tight">
            Semua data pelanggan, prospek, dan transaksi di satu tempat.
          </p>
          <ul className="mt-8 space-y-3 text-sm opacity-90">
            <li>Pipeline penjualan dalam papan kanban</li>
            <li>Riwayat komunikasi tiap pelanggan</li>
            <li>Dashboard dan laporan penjualan real-time</li>
          </ul>
        </div>
        <p className="text-xs opacity-70">NexCRM · proyek portfolio</p>
      </div>
    </div>
  );
}
