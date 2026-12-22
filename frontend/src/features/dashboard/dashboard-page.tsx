import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Target, TrendingUp, Trophy, UserPlus } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth';
import { ACTIVITY_TYPES, STAGES } from '@/lib/constants';
import { formatDate, formatMonth, formatRupiah, formatRupiahShort, timeAgo } from '@/lib/format';
import type { DashboardSummary } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar } from '@/components/ui/avatar';
import { ErrorState, PageHeader, StatusBadge } from '@/components/common';
import { StatCard } from '@/components/stat-card';
import { ACTIVITY_ICONS } from '@/features/activities/activity-timeline';
import { CountUp, EASE, HoverLift, Stagger } from '@/components/motion';

const percent = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('id-ID')}%`;

/**
 * Dashboard dengan tata letak "bento grid": kotak-kotak berbeda ukuran dalam satu grid.
 * Desktop memakai 12 kolom; kotak penting (pendapatan) dibuat besar, angka pendukung kecil.
 * Tablet 6 kolom, HP 1 kolom.
 */
export function DashboardPage() {
  const { user, hasRole } = useAuth();
  // useQuery: ambil data, simpan di cache dengan kunci ['dashboard'].
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardSummary>('/dashboard/summary'),
  });

  const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date());
  const isSales = hasRole('SALES');

  return (
    <>
      <PageHeader
        title="Dashboard Penjualan"
        description={`Halo ${user?.name.split(' ')[0]}, ini ringkasan ${isSales ? 'penjualan Anda' : 'tim'} bulan ${monthName}.`}
      />

      {error ? (
        <Card>
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        </Card>
      ) : isLoading || !data ? (
        <DashboardSkeleton />
      ) : (
        <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-6 xl:auto-rows-[minmax(150px,auto)] xl:grid-cols-12 xl:gap-5">
          {/* 1. Pendapatan: kotak terbesar */}
          <RevenueHero data={data} className="md:col-span-6 xl:col-span-6 xl:row-span-2" />

          {/* 2. Angka pendukung */}
          <div className="md:col-span-3 xl:col-span-3">
            <StatCard
              label="Lead baru"
              value={data.kpis.newLeads.value}
              change={data.kpis.newLeads.change}
              hint="dari bulan lalu"
              icon={<Target />}
            />
          </div>
          <ConversionGauge value={data.kpis.conversionRate.value} className="md:col-span-3 md:row-span-2 xl:col-span-3" />
          <div className="md:col-span-3 xl:col-span-3">
            <StatCard
              label="Nilai pipeline aktif"
              value={data.kpis.pipelineValue.value}
              format={formatRupiahShort}
              hint={`${data.kpis.newCustomers.value} pelanggan baru bulan ini`}
              icon={<TrendingUp />}
            />
          </div>

          {/* 3. Pipeline (lebar) + peringkat sales */}
          <Card className={cn('md:col-span-6', isSales ? 'xl:col-span-12' : 'xl:col-span-7')}>
            <CardHeader>
              <CardTitle>Pipeline penjualan</CardTitle>
              <MoreLink to="/pipeline">Lihat papan</MoreLink>
            </CardHeader>
            <CardContent className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {data.pipeline.map((p, i) => {
                const info = STAGES.find((s) => s.value === p.stage)!;
                const max = Math.max(...data.pipeline.map((x) => x.count), 1);
                return (
                  <div key={p.stage}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px]">
                      <span className="flex items-center gap-2 font-semibold">
                        <span className="size-2 rounded-full" style={{ background: info.color }} aria-hidden="true" />
                        {info.label}
                      </span>
                      <span className="text-muted-foreground">
                        <span className="font-semibold text-foreground">{p.count}</span> lead · {formatRupiahShort(p.value)}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: info.color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${(p.count / max) * 100}%` }}
                        transition={{ duration: 0.9, ease: EASE, delay: 0.25 + i * 0.06 }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {!isSales && (
            <Card className="md:col-span-6 xl:col-span-5">
              <CardHeader>
                <CardTitle>Performa sales bulan ini</CardTitle>
                <Trophy className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="flex flex-col gap-2.5">
                {data.topSales.length === 0 && <p className="text-sm text-muted-foreground">Belum ada penjualan bulan ini.</p>}
                {data.topSales.map((s, i) => {
                  const max = Math.max(...data.topSales.map((x) => x.revenue), 1);
                  return (
                    <div
                      key={s.id}
                      className={cn(
                        'relative isolate flex items-center gap-3 overflow-hidden rounded-xl px-3 py-2.5 text-sm',
                        i === 0 ? 'bg-lime text-ink' : 'bg-muted/60',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-6 items-center justify-center rounded-full text-xs font-bold',
                          i === 0 ? 'bg-ink text-lime' : 'bg-card text-muted-foreground',
                        )}
                      >
                        {i + 1}
                      </span>
                      <span className="flex-1 font-semibold">{s.name}</span>
                      <span className="font-bold tabular-nums">{formatRupiahShort(s.revenue)}</span>
                      {i > 0 && (
                        <motion.span
                          aria-hidden="true"
                          className="absolute inset-y-0 left-0 -z-10 bg-lime/20"
                          initial={{ width: 0 }}
                          animate={{ width: `${(s.revenue / max) * 100}%` }}
                          transition={{ duration: 0.9, ease: EASE, delay: 0.3 + i * 0.08 }}
                        />
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* 4. Aktivitas + tagihan */}
          <Card className="md:col-span-6 xl:col-span-7">
            <CardHeader>
              <CardTitle>Aktivitas terbaru</CardTitle>
              <MoreLink to="/activities">Semua</MoreLink>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              {data.recentActivities.length === 0 && <p className="text-sm text-muted-foreground">Belum ada aktivitas.</p>}
              {data.recentActivities.map((a) => {
                const target = a.lead ?? a.customer;
                const Icon = ACTIVITY_ICONS[a.type];
                return (
                  <div key={a.id} className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/60">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-strong">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate">
                        <span className="font-semibold">{a.subject}</span>
                        <span className="text-muted-foreground"> · {ACTIVITY_TYPES[a.type]}</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {target?.company ?? target?.name} · {timeAgo(a.date)}
                      </p>
                    </div>
                    <Avatar name={a.user.name} />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="flex flex-col md:col-span-6 xl:col-span-5">
            <CardHeader>
              <CardTitle>Tagihan tertunda</CardTitle>
              <MoreLink to="/transactions">Semua</MoreLink>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              {data.dueInvoices.length === 0 && <p className="text-sm text-muted-foreground">Semua tagihan sudah lunas.</p>}
              {data.dueInvoices.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{t.customer?.company ?? t.customer?.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.invoiceNumber} · {formatDate(t.dueDate)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-bold tabular-nums">{formatRupiahShort(t.amount)}</span>
                    <StatusBadge status={t.status} />
                  </div>
                </div>
              ))}
            </CardContent>
            {data.dueInvoices.length > 0 && (
              <div className="mx-5 mb-5 mt-auto flex items-center justify-between rounded-xl bg-primary-soft px-4 py-3 text-sm">
                <span className="font-medium text-primary-strong">Total belum dibayar</span>
                <span className="text-lg font-extrabold tabular-nums">
                  <CountUp value={data.dueInvoices.reduce((sum, t) => sum + t.amount, 0)} format={formatRupiahShort} />
                </span>
              </div>
            )}
          </Card>
        </Stagger>
      )}
    </>
  );
}

function MoreLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-lime hover:text-ink"
    >
      {children}
      <ArrowRight className="size-3 transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );
}

/** Kotak utama: pendapatan bulan ini + grafik area 6 bulan, di atas latar gelap. */
function RevenueHero({ data, className }: { data: DashboardSummary; className?: string }) {
  const { value, change } = data.kpis.revenue;
  const up = (change ?? 0) >= 0;
  return (
    <HoverLift className={className}>
      {/* Warna kartu mengikuti tema (token --hero-*): putih + cahaya lime di mode terang, gelap di mode gelap. */}
      <div className="relative flex h-full min-h-[320px] flex-col overflow-hidden rounded-2xl border border-border/70 bg-hero p-6 text-hero-foreground shadow-card dark:border-white/5">
        {/* Radial gradient: cahaya lime yang memudar ke warna dasar kartu */}
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-[var(--hero-glow)] blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-[var(--hero-glow)] opacity-40 blur-3xl" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-hero-muted">Pendapatan bulan ini</p>
            <p className="mt-2 text-[40px] font-extrabold leading-none tracking-tight tabular-nums sm:text-5xl">
              <CountUp value={value} format={formatRupiahShort} />
            </p>
            {change !== null && (
              <p className="mt-3 flex items-center gap-2 text-[13px] text-hero-muted">
                <span className="inline-flex items-center gap-0.5 rounded-full bg-lime px-2 py-0.5 text-xs font-bold text-ink">
                  {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                  {Math.abs(change)}%
                </span>
                dari bulan lalu
              </p>
            )}
          </div>
          <Link
            to="/reports"
            className="inline-flex items-center gap-1 rounded-full bg-hero-chip px-3 py-1.5 text-xs font-semibold text-hero-foreground transition-colors hover:bg-lime hover:text-ink"
          >
            Laporan <ArrowRight className="size-3" />
          </Link>
        </div>

        <div className="relative -mx-2 mt-6 min-h-[160px] flex-1" role="img" aria-label="Grafik pendapatan 6 bulan terakhir">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.monthlyRevenue} margin={{ top: 8, left: 8, right: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="heroFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a3e635" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="#a3e635" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="month"
                tickFormatter={formatMonth}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--hero-muted)', fontSize: 12 }}
              />
              <Tooltip
                cursor={{ stroke: 'var(--border)' }}
                formatter={(v) => [formatRupiah(Number(v)), 'Pendapatan']}
                labelFormatter={(l) => formatMonth(String(l))}
                contentStyle={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  boxShadow: 'var(--shadow-lift)',
                  color: 'var(--foreground)',
                  fontSize: 13,
                  padding: '8px 12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="var(--hero-line)"
                strokeWidth={2.5}
                fill="url(#heroFill)"
                dot={{ r: 3, fill: 'var(--hero)', stroke: 'var(--hero-line)', strokeWidth: 2 }}
                activeDot={{ r: 5, fill: '#a3e635' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </HoverLift>
  );
}

/** Gauge melingkar tingkat konversi; lingkaran "terisi" dengan animasi Motion. */
function ConversionGauge({ value, className }: { value: number; className?: string }) {
  const r = 52;
  const circumference = 2 * Math.PI * r;
  const pct = Math.min(Math.max(value, 0), 100) / 100;
  return (
    <HoverLift className={className}>
      <div className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-muted-foreground">Tingkat konversi</span>
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary-strong">
            <UserPlus className="size-[18px]" />
          </span>
        </div>
        <div className="flex flex-1 items-center justify-center py-4">
          <div className="relative size-36">
            <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
              <circle cx="60" cy="60" r={r} fill="none" stroke="var(--muted)" strokeWidth="12" />
              <motion.circle
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke="var(--lime)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: circumference * (1 - pct) }}
                transition={{ duration: 1.2, ease: EASE, delay: 0.3 }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold tracking-tight tabular-nums">
                <CountUp value={value} format={percent} />
              </span>
              <span className="text-[11px] font-medium text-muted-foreground">lead jadi deal</span>
            </div>
          </div>
        </div>
        <p className="text-center text-[12.5px] text-muted-foreground">Dibanding semua lead yang sudah ditutup</p>
      </div>
    </HoverLift>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-6 xl:grid-cols-12 xl:gap-5" aria-busy="true" aria-label="Memuat dashboard">
      <Skeleton className="h-80 md:col-span-6 xl:col-span-6 xl:row-span-2" />
      <Skeleton className="h-36 md:col-span-3 xl:col-span-3" />
      <Skeleton className="h-36 md:col-span-3 xl:col-span-3 xl:row-span-2 xl:h-auto" />
      <Skeleton className="h-36 md:col-span-6 xl:col-span-3" />
      <Skeleton className="h-64 md:col-span-6 xl:col-span-7" />
      <Skeleton className="h-64 md:col-span-6 xl:col-span-5" />
    </div>
  );
}
