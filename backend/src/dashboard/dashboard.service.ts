import { Injectable } from '@nestjs/common';
import { LeadStage, TransactionStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthUser } from '../common/decorators/current-user.decorator.js';
import { canSeeAll, ownerFilter } from '../common/utils/access.js';
import { toNumber } from '../common/utils/money.js';
import { conversionRate, groupByMonth, percentChange, startOfMonth } from './dashboard.utils.js';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Ringkasan dashboard. Sales hanya melihat angka miliknya,
   * Admin/Manajer melihat angka seluruh tim.
   */
  async summary(user: AuthUser) {
    const now = new Date();
    const thisMonth = startOfMonth(now);
    const lastMonth = startOfMonth(now, -1);
    const sixMonthsAgo = startOfMonth(now, -5);

    const leadScope = ownerFilter(user);
    const trxScope = canSeeAll(user) ? {} : { customer: { ownerId: user.id } };

    // Query independen dijalankan paralel dengan Promise.all agar lebih cepat.
    const [
      paidRows,
      newLeadsThis,
      newLeadsLast,
      stageGroups,
      newCustomersThis,
      recentActivities,
      dueInvoices,
    ] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { ...trxScope, status: TransactionStatus.PAID, paidAt: { gte: sixMonthsAgo } },
        select: { amount: true, paidAt: true, customer: { select: { owner: { select: { id: true, name: true } } } } },
      }),
      this.prisma.lead.count({ where: { ...leadScope, createdAt: { gte: thisMonth } } }),
      this.prisma.lead.count({ where: { ...leadScope, createdAt: { gte: lastMonth, lt: thisMonth } } }),
      this.prisma.lead.groupBy({ by: ['stage'], where: leadScope, _count: { _all: true }, _sum: { value: true } }),
      this.prisma.customer.count({ where: { ...leadScope, createdAt: { gte: thisMonth } } }),
      this.prisma.activity.findMany({
        where: canSeeAll(user) ? {} : { userId: user.id },
        include: {
          user: { select: { name: true } },
          lead: { select: { id: true, name: true, company: true } },
          customer: { select: { id: true, name: true, company: true } },
        },
        orderBy: { date: 'desc' },
        take: 6,
      }),
      this.prisma.transaction.findMany({
        where: { ...trxScope, status: { in: [TransactionStatus.PENDING, TransactionStatus.OVERDUE] } },
        include: { customer: { select: { id: true, name: true, company: true } } },
        orderBy: { dueDate: 'asc' },
        take: 5,
      }),
    ]);

    const paid = paidRows.map((r) => ({ date: r.paidAt as Date, amount: toNumber(r.amount), owner: r.customer.owner }));
    const sumBetween = (from: Date, to?: Date) =>
      paid.filter((p) => p.date >= from && (!to || p.date < to)).reduce((s, p) => s + p.amount, 0);

    const revenueThis = sumBetween(thisMonth);
    const revenueLast = sumBetween(lastMonth, thisMonth);

    const stages = Object.values(LeadStage).map((stage) => {
      const g = stageGroups.find((s) => s.stage === stage);
      return { stage, count: g?._count._all ?? 0, value: toNumber(g?._sum.value) };
    });
    const won = stages.find((s) => s.stage === LeadStage.WON)?.count ?? 0;
    const lost = stages.find((s) => s.stage === LeadStage.LOST)?.count ?? 0;
    const pipelineValue = stages
      .filter((s) => s.stage !== LeadStage.WON && s.stage !== LeadStage.LOST)
      .reduce((sum, s) => sum + s.value, 0);

    // Peringkat sales bulan ini (hanya untuk Admin/Manajer).
    let topSales: { id: string; name: string; revenue: number }[] = [];
    if (canSeeAll(user)) {
      const map = new Map<string, { id: string; name: string; revenue: number }>();
      for (const p of paid.filter((p) => p.date >= thisMonth)) {
        const row = map.get(p.owner.id) ?? { ...p.owner, revenue: 0 };
        row.revenue += p.amount;
        map.set(p.owner.id, row);
      }
      topSales = [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    }

    return {
      kpis: {
        revenue: { value: revenueThis, change: percentChange(revenueThis, revenueLast) },
        newLeads: { value: newLeadsThis, change: percentChange(newLeadsThis, newLeadsLast) },
        conversionRate: { value: conversionRate(won, lost) },
        pipelineValue: { value: pipelineValue },
        newCustomers: { value: newCustomersThis },
      },
      monthlyRevenue: groupByMonth(paid, now, 6),
      pipeline: stages,
      topSales,
      recentActivities,
      dueInvoices: dueInvoices.map((t) => ({ ...t, amount: toNumber(t.amount) })),
    };
  }
}
