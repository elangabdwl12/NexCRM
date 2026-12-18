import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TransactionStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthUser } from '../common/decorators/current-user.decorator.js';
import { assertOwner, canSeeAll, ownerFilter } from '../common/utils/access.js';
import { toNumber } from '../common/utils/money.js';
import { CreateCustomerDto, CustomerQueryDto, UpdateCustomerDto } from './dto/customer.dto.js';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: AuthUser, query: CustomerQueryDto) {
    const where: Prisma.CustomerWhereInput = {
      ...ownerFilter(user),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { company: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.customer.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true } },
          _count: { select: { transactions: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.customer.count({ where }),
    ]);

    // Total pembelian lunas per pelanggan (satu query groupBy, bukan satu query per pelanggan).
    const totals = await this.prisma.transaction.groupBy({
      by: ['customerId'],
      where: { customerId: { in: items.map((c) => c.id) }, status: TransactionStatus.PAID },
      _sum: { amount: true },
    });
    const totalMap = new Map(totals.map((t) => [t.customerId, toNumber(t._sum.amount)]));

    return {
      items: items.map((c) => ({ ...c, totalPaid: totalMap.get(c.id) ?? 0 })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async findOne(user: AuthUser, id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true } },
        leads: { select: { id: true, name: true, stage: true, value: true }, orderBy: { createdAt: 'desc' } },
        activities: { include: { user: { select: { id: true, name: true } } }, orderBy: { date: 'desc' } },
        transactions: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');
    assertOwner(user, customer.ownerId);

    const transactions = customer.transactions.map((t) => ({ ...t, amount: toNumber(t.amount) }));
    return {
      ...customer,
      leads: customer.leads.map((l) => ({ ...l, value: toNumber(l.value) })),
      transactions,
      totalPaid: transactions.filter((t) => t.status === 'PAID').reduce((sum, t) => sum + t.amount, 0),
    };
  }

  create(user: AuthUser, dto: CreateCustomerDto) {
    const ownerId = canSeeAll(user) && dto.ownerId ? dto.ownerId : user.id;
    return this.prisma.customer.create({ data: { ...dto, email: dto.email?.toLowerCase(), ownerId } });
  }

  async update(user: AuthUser, id: string, dto: UpdateCustomerDto) {
    await this.getOwned(user, id);
    const { ownerId, ...rest } = dto;
    return this.prisma.customer.update({
      where: { id },
      data: { ...rest, email: rest.email?.toLowerCase(), ...(ownerId && canSeeAll(user) ? { ownerId } : {}) },
    });
  }

  async remove(user: AuthUser, id: string) {
    await this.getOwned(user, id);
    await this.prisma.customer.delete({ where: { id } });
    return { success: true };
  }

  private async getOwned(user: AuthUser, id: string) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');
    assertOwner(user, customer.ownerId);
    return customer;
  }
}
