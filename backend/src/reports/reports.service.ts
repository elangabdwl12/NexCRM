import { Injectable } from '@nestjs/common';
import { LeadStage, Prisma, Role, TransactionStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthUser } from '../common/decorators/current-user.decorator.js';
import { canSeeAll } from '../common/utils/access.js';
import { toNumber } from '../common/utils/money.js';
import { conversionRate, percentChange } from '../dashboard/dashboard.utils.js';
import { ReportQueryDto } from './dto/report-query.dto.js';
import { buildTrend, DateRange, parseRange, previousRange, toCsv } from './reports.utils.js';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Sales selalu dibatasi ke dirinya; Admin/Manajer boleh memilih satu sales atau semua. */
  private ownerScope(user: AuthUser, ownerId?: string): string | undefined {
    if (!canSeeAll(user)) return user.id;
    return ownerId;
  }

  private paidWhere(range: DateRange, ownerId?: string): Prisma.TransactionWhereInput {
    return {
      status: TransactionStatus.PAID,
      paidAt: { gte: range.from, lt: range.to },
      ...(ownerId ? { customer: { ownerId } } : {}),
    };
  }

  async sales(user: AuthUser, query: ReportQueryDto) {
    const range = parseRange(query.from, query.to);
    const prev = previousRange(range);
    const ownerId = this.ownerScope(user, query.ownerId);
    const leadOwner = ownerId ? { ownerId } : {};

    const [paid, prevPaid, newLeads, closedLeads, activityCounts, salesUsers] = await Promise.all([
      this.prisma.transaction.findMany({
        where: this.paidWhere(range, ownerId),
        select: {
          amount: true,
          paidAt: true,
          customer: { select: { id: true, name: true, company: true, ownerId: true } },
        },
      }),
      this.prisma.transaction.aggregate({ where: this.paidWhere(prev, ownerId), _sum: { amount: true } }),
      // Lead yang MASUK pada periode ini (untuk analisis sumber).
      this.prisma.lead.findMany({
        where: { ...leadOwner, createdAt: { gte: range.from, lt: range.to } },
        select: { source: true, stage: true, ownerId: true, value: true },
      }),
      // Lead yang DITUTUP (deal/gagal) pada periode ini (untuk konversi).
      this.prisma.lead.findMany({
        where: {
          ...leadOwner,
          stage: { in: [LeadStage.WON, LeadStage.LOST] },
          closedAt: { gte: range.from, lt: range.to },
        },
        select: { stage: true, ownerId: true, value: true },
      }),
      this.prisma.activity.groupBy({
        by: ['userId'],
        where: { date: { gte: range.from, lt: range.to }, ...(ownerId ? { userId: ownerId } : {}) },
        _count: { _all: true },
      }),
      this.prisma.user.findMany({
        where: ownerId ? { id: ownerId } : { role: Role.SALES, isActive: true },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    const paidRows = paid.map((t) => ({ date: t.paidAt as Date, amount: toNumber(t.amount), customer: t.customer }));
    const revenue = paidRows.reduce((s, r) => s + r.amount, 0);
    const won = closedLeads.filter((l) => l.stage === LeadStage.WON);
    const lost = closedLeads.filter((l) => l.stage === LeadStage.LOST);

    // ---- Per sales ----
    const activityMap = new Map(activityCounts.map((a) => [a.userId, a._count._all]));
    const bySales = salesUsers
      .map((u) => {
        const r = paidRows.filter((p) => p.customer.ownerId === u.id).reduce((s, p) => s + p.amount, 0);
        const w = won.filter((l) => l.ownerId === u.id).length;
        const l = lost.filter((x) => x.ownerId === u.id).length;
        return {
          id: u.id,
          name: u.name,
          revenue: r,
          won: w,
          lost: l,
          conversionRate: conversionRate(w, l),
          newLeads: newLeads.filter((x) => x.ownerId === u.id).length,
          activities: activityMap.get(u.id) ?? 0,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    // ---- Per sumber lead ----
    const sourceMap = new Map<string, { source: string; leads: number; won: number; value: number }>();
    for (const l of newLeads) {
      const key = l.source ?? 'Tidak diketahui';
      const row = sourceMap.get(key) ?? { source: key, leads: 0, won: 0, value: 0 };
      row.leads += 1;
      row.value += toNumber(l.value);
      if (l.stage === LeadStage.WON) row.won += 1;
      sourceMap.set(key, row);
    }
    const bySource = [...sourceMap.values()]
      .map((s) => ({ ...s, conversionRate: s.leads ? Math.round((s.won / s.leads) * 1000) / 10 : 0 }))
      .sort((a, b) => b.leads - a.leads);

    // ---- Pelanggan teratas ----
    const customerMap = new Map<string, { id: string; name: string; revenue: number; invoices: number }>();
    for (const p of paidRows) {
      const row = customerMap.get(p.customer.id) ?? {
        id: p.customer.id,
        name: p.customer.company ?? p.customer.name,
        revenue: 0,
        invoices: 0,
      };
      row.revenue += p.amount;
      row.invoices += 1;
      customerMap.set(p.customer.id, row);
    }
    const topCustomers = [...customerMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

    return {
      range: { from: range.from, to: new Date(range.to.getTime() - 1) },
      summary: {
        revenue,
        revenueChange: percentChange(revenue, toNumber(prevPaid._sum.amount)),
        paidInvoices: paidRows.length,
        averageInvoice: paidRows.length ? Math.round(revenue / paidRows.length) : 0,
        newLeads: newLeads.length,
        won: won.length,
        lost: lost.length,
        wonValue: won.reduce((s, l) => s + toNumber(l.value), 0),
        conversionRate: conversionRate(won.length, lost.length),
      },
      trend: buildTrend(paidRows, range),
      bySales,
      bySource,
      topCustomers,
    };
  }

  /** Ekspor transaksi lunas pada periode ini sebagai CSV (bisa dibuka di Excel). */
  async salesCsv(user: AuthUser, query: ReportQueryDto) {
    const range = parseRange(query.from, query.to);
    const ownerId = this.ownerScope(user, query.ownerId);

    const rows = await this.prisma.transaction.findMany({
      where: this.paidWhere(range, ownerId),
      include: { customer: { select: { name: true, company: true, owner: { select: { name: true } } } } },
      orderBy: { paidAt: 'asc' },
    });

    // Tanggal ditulis dalam zona waktu server (bukan UTC dari toISOString) agar tidak bergeser sehari.
    const fmt = (d: Date | null) =>
      d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';
    const csv = toCsv([
      ['No. Invoice', 'Tanggal Bayar', 'Pelanggan', 'Perusahaan', 'Sales', 'Keterangan', 'Jumlah (Rp)'],
      ...rows.map((t) => [
        t.invoiceNumber,
        fmt(t.paidAt),
        t.customer.name,
        t.customer.company,
        t.customer.owner.name,
        t.description,
        toNumber(t.amount),
      ]),
    ]);

    const filename = `laporan-penjualan_${fmt(range.from)}_${fmt(new Date(range.to.getTime() - 1))}.csv`;
    return { csv, filename };
  }
}
