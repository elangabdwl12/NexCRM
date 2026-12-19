import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TransactionStatus, AuditAction, AuditEntity } from '../generated/prisma/client.js';
import { AuditService } from '../audit/audit.service.js';
import { diffChanges, snapshot } from '../audit/audit.utils.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthUser } from '../common/decorators/current-user.decorator.js';
import { assertOwner, canSeeAll, ownerFilter } from '../common/utils/access.js';
import { toNumber } from '../common/utils/money.js';
import { assertActiveOwner, normalizeEmail } from '../common/utils/fields.js';
import { CreateCustomerDto, CustomerQueryDto, UpdateCustomerDto } from './dto/customer.dto.js';

/** Field pelanggan yang dicatat di audit log ("owner" = nama sales pemilik). */
const CUSTOMER_FIELDS: ('name' | 'company' | 'email' | 'phone' | 'address' | 'owner')[] = [
  'name',
  'company',
  'email',
  'phone',
  'address',
  'owner',
];
const customerView = <T extends { owner: { name: string } }>(c: T) => ({ ...c, owner: c.owner.name });

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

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

  async create(user: AuthUser, dto: CreateCustomerDto) {
    const ownerId = canSeeAll(user) && dto.ownerId ? dto.ownerId : user.id;
    if (ownerId !== user.id) await assertActiveOwner(this.prisma, ownerId);
    const customer = await this.prisma.customer.create({
      data: { ...dto, email: normalizeEmail(dto.email), ownerId },
      include: { owner: { select: { name: true } } },
    });
    await this.audit.log({
      action: AuditAction.CREATE,
      entityType: AuditEntity.CUSTOMER,
      entityId: customer.id,
      entityLabel: customer.company ?? customer.name,
      changes: snapshot(customerView(customer), CUSTOMER_FIELDS, 'to'),
      actor: user,
    });
    const { owner: _owner, ...rest } = customer;
    return rest;
  }

  async update(user: AuthUser, id: string, dto: UpdateCustomerDto) {
    const before = await this.getOwned(user, id);
    const { ownerId, ...rest } = dto;
    if (ownerId && canSeeAll(user) && ownerId !== before.ownerId) await assertActiveOwner(this.prisma, ownerId);
    const updated = await this.prisma.customer.update({
      where: { id },
      data: { ...rest, email: normalizeEmail(rest.email), ...(ownerId && canSeeAll(user) ? { ownerId } : {}) },
      include: { owner: { select: { name: true } } },
    });
    await this.audit.log({
      action: AuditAction.UPDATE,
      entityType: AuditEntity.CUSTOMER,
      entityId: id,
      entityLabel: updated.company ?? updated.name,
      changes: diffChanges(customerView(before), customerView(updated), CUSTOMER_FIELDS),
      actor: user,
    });
    const { owner: _owner, ...result } = updated;
    return result;
  }

  async remove(user: AuthUser, id: string) {
    const customer = await this.getOwned(user, id);
    await this.prisma.customer.delete({ where: { id } });
    await this.audit.log({
      action: AuditAction.DELETE,
      entityType: AuditEntity.CUSTOMER,
      entityId: id,
      entityLabel: customer.company ?? customer.name,
      changes: snapshot(customerView(customer), CUSTOMER_FIELDS, 'from'),
      actor: user,
    });
    return { success: true };
  }

  private async getOwned(user: AuthUser, id: string) {
    const customer = await this.prisma.customer.findUnique({ where: { id }, include: { owner: { select: { name: true } } } });
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');
    assertOwner(user, customer.ownerId);
    return customer;
  }
}
