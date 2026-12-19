import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { prefersReducedMotion } from '@/components/motion';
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

  /**
   * Intro halaman login dengan timeline GSAP:
   * teks judul naik satu per satu, stabilo lime "menyapu", kartu mini masuk lalu melayang terus,
   * sementara form di kanan muncul berurutan.
   */
  const scope = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.hero-in', { y: 16, opacity: 0, duration: 0.6, stagger: 0.1 })
        .from('.hero-line', { yPercent: 60, opacity: 0, duration: 0.8, stagger: 0.12 }, '<0.1')
        .from('.hero-mark', { scaleX: 0, transformOrigin: 'left center', duration: 0.7, ease: 'expo.out' }, '-=0.35')
        .from('.hero-card', { y: 40, opacity: 0, duration: 0.8, stagger: 0.15 }, '-=0.5')
        .from('.hero-bar', { scaleY: 0, transformOrigin: 'bottom', duration: 0.6, stagger: 0.05 }, '-=0.6')
        .from('.login-in', { y: 18, opacity: 0, duration: 0.6, stagger: 0.07 }, 0.15);
      gsap.to('.hero-card', { y: '-=10', duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.8, delay: 1.6 });
      gsap.to('.hero-glow', { x: 60, y: -40, scale: 1.15, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    },
    { scope },
  );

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
    <div ref={scope} className="grid min-h-screen bg-background lg:grid-cols-[1.1fr_1fr]">
      <HeroPanel />

      <div className="relative flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[400px]">
          <div className="login-in mb-10 flex items-center gap-2.5 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-ink text-lg font-extrabold text-lime">N</div>
            <span className="text-xl font-bold tracking-tight">NexCRM</span>
          </div>
          <p className="login-in inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-strong">
            <span className="size-1.5 animate-pulse rounded-full bg-lime" /> Selamat datang kembali
          </p>
          <h1 className="login-in mt-4 text-[32px] font-extrabold leading-tight tracking-tight">Masuk ke akun Anda</h1>
          <p className="login-in mt-2 text-sm text-muted-foreground">Kelola pelanggan, prospek, dan penjualan tim Anda.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 flex flex-col gap-4" noValidate>
            {serverError && (
              <div role="alert" className="rounded-xl bg-danger-soft px-3.5 py-3 text-sm text-danger">
                {serverError}
              </div>
            )}
            <div className="login-in">
              <Field label="Email" htmlFor="email" error={errors.email?.message}>
                <Input id="email" type="email" autoComplete="email" className="h-12" aria-invalid={!!errors.email} {...register('email')} />
              </Field>
            </div>
            <div className="login-in">
              <Field label="Password" htmlFor="password" error={errors.password?.message}>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  className="h-12"
                  aria-invalid={!!errors.password}
                  {...register('password')}
                />
              </Field>
            </div>
            <Button type="submit" loading={isSubmitting} className="login-in mt-2 h-12 w-full text-[15px]">
              Masuk <ArrowRight />
            </Button>
          </form>

          <div className="login-in mt-8 rounded-2xl border border-dashed border-border bg-card/60 p-4">
            <p className="text-[13px] font-semibold">Akun demo (password: password123)</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Klik salah satu untuk mengisi form otomatis.</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {DEMO.map((d) => (
                <Button
                  key={d.email}
                  variant="outline"
                  size="sm"
                  className="hover:border-lime hover:bg-primary-soft"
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
    </div>
  );
}

/** Panel kiri (desktop): judul besar + kartu-kartu mini yang melayang, dianimasikan dengan GSAP. */
function HeroPanel() {
  return (
    <div className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
      {/* pola grid & cahaya lime di latar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:44px_44px]"
      />
      <div aria-hidden="true" className="hero-glow pointer-events-none absolute -left-24 top-1/3 size-[420px] rounded-full bg-lime/20 blur-[110px]" />

      <div className="hero-in relative flex items-center gap-2.5">
        <div className="flex size-10 items-center justify-center rounded-xl bg-lime text-lg font-extrabold text-ink">N</div>
        <span className="text-xl font-bold tracking-tight">NexCRM</span>
      </div>

      <div className="relative">
        <p className="hero-in text-sm font-semibold uppercase tracking-[0.16em] text-lime">CRM untuk tim penjualan</p>
        <h2 className="mt-4 max-w-lg text-[44px] font-extrabold leading-[1.08] tracking-tight">
          <span className="hero-line block">Semua pelanggan,</span>
          <span className="hero-line block">prospek, dan transaksi</span>
          <span className="hero-line block">
            di <span className="relative inline-block text-ink"><span className="hero-mark absolute inset-0 -skew-x-6 rounded-lg bg-lime" /><span className="relative px-2">satu tempat.</span></span>
          </span>
        </h2>

        <div className="relative mt-12 h-[190px] max-w-lg" aria-hidden="true">
          <div className="hero-card absolute left-0 top-0 w-60 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md">
            <p className="text-xs text-white/60">Pendapatan bulan ini</p>
            <p className="mt-1 text-2xl font-bold">Rp 145 jt</p>
            <div className="mt-3 flex h-12 items-end gap-1.5">
              {[40, 62, 48, 75, 58, 92].map((h, i) => (
                <span key={i} className="hero-bar flex-1 rounded-sm bg-lime" style={{ height: `${h}%`, opacity: 0.45 + i * 0.1 }} />
              ))}
            </div>
          </div>
          <div className="hero-card absolute left-56 top-16 w-56 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-full bg-lime text-xs font-bold text-ink">AP</span>
              <div>
                <p className="text-sm font-semibold">Deal baru!</p>
                <p className="text-xs text-white/60">PT Nusantara Digital</p>
              </div>
            </div>
            <p className="mt-3 inline-flex rounded-full bg-lime/15 px-2 py-0.5 text-xs font-semibold text-lime">+ Rp 85 jt</p>
          </div>
        </div>
      </div>

      <div className="hero-in relative flex items-center gap-6 text-sm text-white/60">
        <span>Pipeline kanban</span>
        <span className="size-1 rounded-full bg-white/30" />
        <span>Laporan real-time</span>
        <span className="size-1 rounded-full bg-white/30" />
        <span>Hak akses per role</span>
      </div>
    </div>
  );
}
