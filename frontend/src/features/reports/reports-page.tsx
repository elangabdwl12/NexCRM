import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CircleDollarSign, Download, FileCheck2, Handshake, Percent } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatDate, formatMonth, formatRupiah, formatRupiahShort } from '@/lib/format';
import type { SalesReport } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/auth';
import { useUserOptions } from '@/hooks/use-user-options';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, Td, Th } from '@/components/ui/table';
import { ErrorState, PageHeader } from '@/components/common';
import { StatCard } from '@/components/stat-card';
import { PRESETS, presetRange, type PresetKey } from './report-presets';

/** "2026-12-05" → "5 Des", "2026-12" → "Des" */
function periodLabel(period: string) {
  if (period.length === 7) return formatMonth(period);
  const [y, m, d] = period.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(y!, m! - 1, d!));
}

export function ReportsPage() {
  const { hasRole } = useAuth();
  const { data: users } = useUserOptions();
  const [preset, setPreset] = useState<PresetKey | 'custom'>('this-month');
  const [range, setRange] = useState(() => presetRange('this-month'));
  const [ownerId, setOwnerId] = useState('');
  const [exporting, setExporting] = useState(false);

  const query = { from: range.from, to: range.to, ownerId };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['reports', 'sales', query],
    queryFn: () => api.get<SalesReport>('/reports/sales', query),
    placeholderData: keepPreviousData,
    enabled: !!range.from && !!range.to,
  });

  const exportCsv = async () => {
    setExporting(true);
    try {
      await api.download('/reports/sales/export', query, 'laporan-penjualan.csv');
      toast.success('Laporan diunduh');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  const s = data?.summary;

  return (
    <>
      <PageHeader
        title="Laporan Penjualan"
        description={
          data
            ? `Periode ${formatDate(range.from)} – ${formatDate(range.to)}`
            : 'Analisis pendapatan, performa sales, dan sumber lead.'
        }
        actions={
          <Button variant="outline" onClick={exportCsv} loading={exporting} disabled={!data}>
            <Download /> Ekspor CSV
          </Button>
        }
      />

      <Card className="mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilihan periode">
          {PRESETS.map((p) => (
            <Button
              key={p.key}
              size="sm"
              variant={preset === p.key ? 'default' : 'outline'}
              aria-pressed={preset === p.key}
              onClick={() => {
                setPreset(p.key);
                setRange(presetRange(p.key));
              }}
            >
              {p.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-3 sm:ml-auto">
          <div className="flex flex-col gap-1">
            <Label htmlFor="r-from" className="text-xs">
              Dari
            </Label>
            <Input
              id="r-from"
              type="date"
              value={range.from}
              max={range.to}
              onChange={(e) => {
                setPreset('custom');
                setRange((r) => ({ ...r, from: e.target.value }));
              }}
              className="h-9 w-40"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="r-to" className="text-xs">
              Sampai
            </Label>
            <Input
              id="r-to"
              type="date"
              value={range.to}
              min={range.from}
              onChange={(e) => {
                setPreset('custom');
                setRange((r) => ({ ...r, to: e.target.value }));
              }}
              className="h-9 w-40"
            />
          </div>
          {hasRole('ADMIN', 'MANAGER') && (
            <div className="flex flex-col gap-1">
              <Label htmlFor="r-owner" className="text-xs">
                Sales
              </Label>
              <Select id="r-owner" value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className="h-9 w-44">
                <option value="">Semua sales</option>
                {users
                  ?.filter((u) => u.role === 'SALES')
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
              </Select>
            </div>
          )}
        </div>
      </Card>

      {error ? (
        <Card>
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        </Card>
      ) : isLoading || !data || !s ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
          <Skeleton className="h-80 rounded-xl sm:col-span-2 xl:col-span-4" />
        </div>
      ) : (
        <div className={cn('flex flex-col gap-4 transition-opacity', isFetching && 'opacity-60')}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Pendapatan"
              value={s.revenue}
              format={formatRupiahShort}
              highlight
              change={s.revenueChange}
              hint="dari periode sebelumnya"
              icon={<CircleDollarSign />}
            />
            <StatCard
              label="Invoice lunas"
              value={s.paidInvoices}
              hint={`rata-rata ${formatRupiahShort(s.averageInvoice)}`}
              icon={<FileCheck2 />}
            />
            <StatCard
              label="Deal ditutup"
              value={s.won}
              hint={`senilai ${formatRupiahShort(s.wonValue)} · ${s.lost} gagal`}
              icon={<Handshake />}
            />
            <StatCard
              label="Tingkat konversi"
              value={s.conversionRate}
              format={(n) => `${(Math.round(n * 10) / 10).toLocaleString('id-ID')}%`}
              hint={`${s.newLeads} lead baru masuk`}
              icon={<Percent />}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Tren pendapatan</CardTitle>
              <span className="text-[13px] text-muted-foreground">
                per {data.trend.granularity === 'day' ? 'hari' : 'bulan'}
              </span>
            </CardHeader>
            <CardContent>
              <div className="h-72" role="img" aria-label="Grafik tren pendapatan">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.trend.points} margin={{ left: 8, right: 8 }}>
                    <defs>
                      <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--lime)" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="var(--lime)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="period"
                      tickFormatter={periodLabel}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={24}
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
                      formatter={(v) => [formatRupiah(Number(v)), 'Pendapatan']}
                      labelFormatter={(l) => periodLabel(String(l))}
                      contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 13, boxShadow: 'var(--shadow-lift)', padding: '8px 12px' }}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#revFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Performa per sales</CardTitle>
            </CardHeader>
            <div className="pt-4">
              {data.bySales.length === 0 ? (
                <p className="px-5 pb-5 text-sm text-muted-foreground">Belum ada data sales.</p>
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <Th>Sales</Th>
                      <Th className="text-right">Pendapatan</Th>
                      <Th className="text-right">Deal</Th>
                      <Th className="text-right">Gagal</Th>
                      <Th className="text-right">Konversi</Th>
                      <Th className="text-right">Lead baru</Th>
                      <Th className="text-right">Aktivitas</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.bySales.map((r) => (
                      <tr key={r.id}>
                        <Td>
                          <span className="flex items-center gap-2 whitespace-nowrap font-medium">
                            <Avatar name={r.name} />
                            {r.name}
                          </span>
                        </Td>
                        <Td className="whitespace-nowrap text-right font-semibold">{formatRupiah(r.revenue)}</Td>
                        <Td className="text-right">{r.won}</Td>
                        <Td className="text-right">{r.lost}</Td>
                        <Td className="text-right">{r.conversionRate.toLocaleString('id-ID')}%</Td>
                        <Td className="text-right">{r.newLeads}</Td>
                        <Td className="text-right">{r.activities}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </div>
          </Card>

          <div className="grid gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Sumber lead</CardTitle>
                <span className="text-[13px] text-muted-foreground">lead yang masuk di periode ini</span>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {data.bySource.length === 0 && <p className="text-sm text-muted-foreground">Tidak ada lead baru.</p>}
                {data.bySource.map((src) => {
                  const max = Math.max(...data.bySource.map((x) => x.leads), 1);
                  return (
                    <div key={src.source}>
                      <div className="mb-1.5 flex justify-between gap-2 text-[13px]">
                        <span className="font-medium">{src.source}</span>
                        <span className="text-muted-foreground">
                          {src.leads} lead · {src.won} deal · konversi {src.conversionRate.toLocaleString('id-ID')}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-muted">
                        <div className="h-2 rounded-full bg-primary" style={{ width: `${(src.leads / max) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Pelanggan teratas</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {data.topCustomers.length === 0 && <p className="text-sm text-muted-foreground">Belum ada pembayaran.</p>}
                {data.topCustomers.map((c, i) => (
                  <div key={c.id} className="flex items-center gap-3 text-sm">
                    <span className="w-4 text-xs font-semibold text-muted-foreground">{i + 1}</span>
                    <Link to={`/customers/${c.id}`} className="min-w-0 flex-1 truncate font-medium hover:text-primary-strong hover:underline">
                      {c.name}
                    </Link>
                    <span className="text-xs text-muted-foreground">{c.invoices} invoice</span>
                    <span className="w-24 text-right font-semibold">{formatRupiahShort(c.revenue)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
