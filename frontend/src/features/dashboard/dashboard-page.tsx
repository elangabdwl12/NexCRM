import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CircleDollarSign, Percent, Target, TrendingUp } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth';
import { ACTIVITY_TYPES, STAGES } from '@/lib/constants';
import { formatDate, formatMonth, formatRupiah, formatRupiahShort, timeAgo } from '@/lib/format';
import type { DashboardSummary } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar } from '@/components/ui/avatar';
import { ErrorState, PageHeader, StatusBadge } from '@/components/common';
import { StatCard } from '@/components/stat-card';
import { EASE, Stagger } from '@/components/motion';
import { motion } from 'motion/react';

export function DashboardPage() {
  const { user, hasRole } = useAuth();
  // useQuery: ambil data, simpan di cache dengan kunci ['dashboard'].
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardSummary>('/dashboard/summary'),
  });

  const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date());

  return (
    <>
      <PageHeader
        title="Dashboard Penjualan"
        description={`Halo ${user?.name.split(' ')[0]}, ini ringkasan ${hasRole('SALES') ? 'penjualan Anda' : 'tim'} bulan ${monthName}.`}
      />

      {error ? (
        <Card>
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        </Card>
      ) : isLoading || !data ? (
        <DashboardSkeleton />
      ) : (
        <Stagger className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Pendapatan bulan ini"
              value={data.kpis.revenue.value}
              format={formatRupiahShort}
              highlight
              change={data.kpis.revenue.change}
              hint="dari bulan lalu"
              icon={<CircleDollarSign />}
            />
            <StatCard
              label="Lead baru"
              value={data.kpis.newLeads.value}
              change={data.kpis.newLeads.change}
              hint="dari bulan lalu"
              icon={<Target />}
            />
            <StatCard
              label="Tingkat konversi"
              value={data.kpis.conversionRate.value}
              format={(n) => `${(Math.round(n * 10) / 10).toLocaleString('id-ID')}%`}
              hint="lead deal dibanding yang ditutup"
              icon={<Percent />}
            />
            <StatCard
              label="Nilai pipeline aktif"
              value={data.kpis.pipelineValue.value}
              format={formatRupiahShort}
              hint={`${data.kpis.newCustomers.value} pelanggan baru bulan ini`}
              icon={<TrendingUp />}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Pendapatan 6 bulan terakhir</CardTitle>
                <span className="text-[13px] text-muted-foreground">Transaksi lunas</span>
              </CardHeader>
              <CardContent>
                <div className="h-72" role="img" aria-label="Grafik pendapatan bulanan">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.monthlyRevenue} margin={{ left: 8, right: 8 }}>
                      <CartesianGrid vertical={false} stroke="var(--border)" />
                      <XAxis
                        dataKey="month"
                        tickFormatter={formatMonth}
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                      />
                      <YAxis
                        tickFormatter={(v) => formatRupiahShort(v).replace('Rp ', '')}
                        tickLine={false}
                        axisLine={false}
                        width={56}
                        tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                      />
                      <Tooltip
                        cursor={{ fill: 'var(--muted)' }}
                        formatter={(v) => [formatRupiah(Number(v)), 'Pendapatan']}
                        labelFormatter={(l) => formatMonth(String(l))}
                        contentStyle={{
                          background: 'var(--card)',
                          border: '1px solid var(--border)',
                          borderRadius: 12,
                          boxShadow: 'var(--shadow-lift)',
                          padding: '8px 12px',
                          fontSize: 13,
                        }}
                      />
                      <Bar dataKey="revenue" fill="var(--chart-1)" radius={[6, 6, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Pipeline penjualan</CardTitle>
                <Link to="/pipeline" className="text-[13px] font-medium text-primary-strong hover:underline">
                  Lihat papan
                </Link>
              </CardHeader>
              <CardContent className="flex flex-col gap-3.5">
                {data.pipeline.map((p) => {
                  const info = STAGES.find((s) => s.value === p.stage)!;
                  const max = Math.max(...data.pipeline.map((x) => x.count), 1);
                  return (
                    <div key={p.stage}>
                      <div className="mb-1.5 flex justify-between text-[13px]">
                        <span className="font-medium">{info.label}</span>
                        <span className="text-muted-foreground">
                          {p.count} lead · {formatRupiahShort(p.value)}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <motion.div
                          className="h-2 rounded-full"
                          style={{ background: info.color }}
                          initial={{ width: 0 }}
                          animate={{ width: `${(p.count / max) * 100}%` }}
                          transition={{ duration: 0.9, ease: EASE, delay: 0.25 }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Card className={hasRole('SALES') ? 'xl:col-span-2' : ''}>
              <CardHeader>
                <CardTitle>Aktivitas terbaru</CardTitle>
                <Link to="/activities" className="text-[13px] font-medium text-primary-strong hover:underline">
                  Semua
                </Link>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {data.recentActivities.length === 0 && <p className="text-sm text-muted-foreground">Belum ada aktivitas.</p>}
                {data.recentActivities.map((a) => {
                  const target = a.lead ?? a.customer;
                  return (
                    <div key={a.id} className="flex gap-3">
                      <Avatar name={a.user.name} />
                      <div className="min-w-0 text-sm">
                        <p className="truncate">
                          <span className="font-medium">{a.subject}</span>
                          <span className="text-muted-foreground"> · {ACTIVITY_TYPES[a.type]}</span>
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {target?.company ?? target?.name} · {a.user.name} · {timeAgo(a.date)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tagihan tertunda</CardTitle>
                <Link to="/transactions" className="text-[13px] font-medium text-primary-strong hover:underline">
                  Semua
                </Link>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {data.dueInvoices.length === 0 && <p className="text-sm text-muted-foreground">Semua tagihan sudah lunas.</p>}
                {data.dueInvoices.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.customer?.company ?? t.customer?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.invoiceNumber} · {formatDate(t.dueDate)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-semibold">{formatRupiahShort(t.amount)}</span>
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {!hasRole('SALES') && (
              <Card>
                <CardHeader>
                  <CardTitle>Performa sales bulan ini</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {data.topSales.length === 0 && <p className="text-sm text-muted-foreground">Belum ada penjualan bulan ini.</p>}
                  {data.topSales.map((s, i) => (
                    <div key={s.id} className="flex items-center gap-3 text-sm">
                      <span className="w-4 text-xs font-semibold text-muted-foreground">{i + 1}</span>
                      <Avatar name={s.name} />
                      <span className="flex-1 font-medium">{s.name}</span>
                      <span className="font-semibold">{formatRupiahShort(s.revenue)}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </Stagger>
      )}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Memuat dashboard">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <Skeleton className="h-96 rounded-2xl xl:col-span-2" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}
