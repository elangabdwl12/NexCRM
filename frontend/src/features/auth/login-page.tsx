import { useRef, useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { prefersReducedMotion } from '@/components/motion';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/context/auth';
import { cn } from '@/lib/utils';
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
  { label: 'Admin', email: 'admin@nexcrm.id', initials: 'AN', desc: 'Akses penuh' },
  { label: 'Manajer', email: 'manajer@nexcrm.id', initials: 'RH', desc: 'Pantau tim' },
  { label: 'Sales', email: 'andi@nexcrm.id', initials: 'AP', desc: 'Lead sendiri' },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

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

      <div className="relative flex flex-col overflow-hidden">
        {/* Latar halus: cahaya lime samar + pola titik, supaya sisi kanan tidak terasa kosong */}
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 size-[420px] rounded-full bg-lime/15 blur-[120px]" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(var(--color-border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]"
        />

        {/* Pita atas versi HP: menggantikan panel kiri yang disembunyikan */}
        <div className="login-in relative overflow-hidden bg-ink px-6 pb-8 pt-7 text-white lg:hidden">
          <div aria-hidden="true" className="pointer-events-none absolute -left-10 top-4 size-48 rounded-full bg-lime/25 blur-[70px]" />
          <div className="relative flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-lime text-base font-extrabold text-ink">N</div>
            <span className="text-lg font-bold tracking-tight">NexCRM</span>
          </div>
          <p className="relative mt-5 text-2xl font-extrabold leading-tight tracking-tight">
            Semua pelanggan &amp; transaksi di <span className="text-lime">satu tempat.</span>
          </p>
        </div>

        <div className="relative flex flex-1 items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-[420px]">
            <p className="login-in inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-strong">
              <span className="size-1.5 animate-pulse rounded-full bg-lime" /> Selamat datang kembali
            </p>
            <h1 className="login-in mt-4 text-[28px] font-extrabold leading-tight tracking-tight sm:text-[32px]">Masuk ke akun Anda</h1>
            <p className="login-in mt-2 text-sm text-muted-foreground">Kelola pelanggan, prospek, dan penjualan tim Anda.</p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-8 flex flex-col gap-4" noValidate>
              {serverError && (
                <div role="alert" className="rounded-xl bg-danger-soft px-3.5 py-3 text-sm text-danger">
                  {serverError}
                </div>
              )}
              <div className="login-in">
                <Field label="Email" htmlFor="email" error={errors.email?.message}>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="nama@perusahaan.com"
                      className="h-12 pl-11"
                      aria-invalid={!!errors.email}
                      {...register('email')}
                    />
                  </div>
                </Field>
              </div>
              <div className="login-in">
                <Field label="Password" htmlFor="password" error={errors.password?.message}>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="h-12 px-11"
                      aria-invalid={!!errors.password}
                      {...register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                    </button>
                  </div>
                </Field>
              </div>
              <Button type="submit" loading={isSubmitting} className="login-in group mt-2 h-12 w-full text-[15px]">
                Masuk <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
              </Button>
            </form>

            <div className="login-in mt-10">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                atau coba akun demo
                <span className="h-px flex-1 bg-border" />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {DEMO.map((d) => {
                  const active = picked === d.email;
                  return (
                    <button
                      key={d.email}
                      type="button"
                      aria-label={d.label}
                      aria-pressed={active}
                      onClick={() => {
                        setValue('email', d.email, { shouldValidate: true });
                        setValue('password', 'password123', { shouldValidate: true });
                        setPicked(d.email);
                      }}
                      className={cn(
                        'relative flex flex-col items-center gap-1.5 rounded-2xl border bg-card px-2 py-3.5 text-center shadow-card transition-all hover:-translate-y-0.5 hover:border-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
                        active ? 'border-lime ring-2 ring-lime/40' : 'border-border/70',
                      )}
                    >
                      {active && (
                        <span className="absolute right-2 top-2 flex size-4 items-center justify-center rounded-full bg-lime text-ink">
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                      )}
                      <span className={cn('flex size-9 items-center justify-center rounded-full text-xs font-bold', active ? 'bg-lime text-ink' : 'bg-ink text-lime dark:bg-lime/15')}>
                        {d.initials}
                      </span>
                      <span className="text-sm font-semibold">{d.label}</span>
                      <span className="text-[11px] leading-none text-muted-foreground">{d.desc}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Klik untuk mengisi form otomatis · password: <span className="font-semibold text-foreground">password123</span>
              </p>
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
