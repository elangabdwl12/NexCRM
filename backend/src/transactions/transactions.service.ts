import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AuditEntity, Prisma, TransactionStatus } from '../generated/prisma/client.js';
import { AuditService } from '../audit/audit.service.js';
import { diffChanges, snapshot } from '../audit/audit.utils.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthUser } from '../common/decorators/current-user.decorator.js';
import { assertOwner, canSeeAll } from '../common/utils/access.js';
import { toNumber } from '../common/utils/money.js';
import { CreateTransactionDto, TransactionQueryDto, UpdateTransactionDto } from './dto/transaction.dto.js';

/** Field transaksi yang dicatat di audit log. */
const TRX_FIELDS: ('description' | 'amount' | 'status' | 'dueDate' | 'paidAt')[] = [
  'description',
  'amount',
  'status',
  'dueDate',
  'paidAt',
];

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Transaksi PENDING yang lewat jatuh tempo otomatis ditandai OVERDUE. */
  private markOverdue() {
    return this.prisma.transaction.updateMany({
      where: { status: TransactionStatus.PENDING, dueDate: { lt: new Date() } },
      data: { status: TransactionStatus.OVERDUE },
    });
  }

  async findAll(user: AuthUser, query: TransactionQueryDto) {
    await this.markOverdue();

    const where: Prisma.TransactionWhereInput = {
      // Sales hanya melihat transaksi dari pelanggan miliknya.
      ...(canSeeAll(user) ? {} : { customer: { ownerId: user.id } }),
      ...(query.status ? { status: query.status } : {}),
      ...(query.customerId ? { customerId: query.customerId } : {}),
      ...(query.search
        ? {
            OR: [
              { invoiceNumber: { contains: query.search, mode: 'insensitive' } },
              { customer: { name: { contains: query.search, mode: 'insensitive' } } },
              { customer: { company: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, total, sums] = await this.prisma.$transaction([
      this.prisma.transaction.findMany({
        where,
        include: { customer: { select: { id: true, name: true, company: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.transaction.count({ where }),
      this.prisma.transaction.groupBy({
        by: ['status'],
        where: canSeeAll(user) ? {} : { customer: { ownerId: user.id } },
        _sum: { amount: true },
        orderBy: { status: 'asc' },
      }),
    ]);

    const summary = { PAID: 0, PENDING: 0, OVERDUE: 0 };
    for (const s of sums) summary[s.status] = toNumber(s._sum?.amount);

    return {
      items: items.map((t) => ({ ...t, amount: toNumber(t.amount) })),
      total,
      page: query.page,
      pageSize: query.pageSize,
      summary,
    };
  }

  async create(user: AuthUser, dto: CreateTransactionDto) {
    const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');
    assertOwner(user, customer.ownerId);

    const status = dto.status ?? TransactionStatus.PENDING;
    const trx = await this.prisma.transaction.create({
      data: {
        ...dto,
        status,
        dueDate: new Date(dto.dueDate),
        paidAt: status === TransactionStatus.PAID ? new Date() : null,
        invoiceNumber: await this.nextInvoiceNumber(),
      },
    });
    await this.audit.log({
      action: AuditAction.CREATE,
      entityType: AuditEntity.TRANSACTION,
      entityId: trx.id,
      entityLabel: trx.invoiceNumber,
      changes: snapshot({ ...trx, customer: customer.company ?? customer.name }, ['customer', ...TRX_FIELDS], 'to'),
      actor: user,
    });
    return { ...trx, amount: toNumber(trx.amount) };
  }

  async update(user: AuthUser, id: string, dto: UpdateTransactionDto) {
    const trx = await this.getOwned(user, id);
    const updated = await this.prisma.transaction.update({
      where: { id },
      data: {
        ...dto,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        // Saat status berubah menjadi PAID, catat tanggal pelunasan.
        paidAt:
          dto.status === undefined ? undefined : dto.status === TransactionStatus.PAID ? (trx.paidAt ?? new Date()) : null,
      },
    });
    await this.audit.log({
      action: AuditAction.UPDATE,
      entityType: AuditEntity.TRANSACTION,
      entityId: id,
      entityLabel: updated.invoiceNumber,
      changes: diffChanges(trx, updated, TRX_FIELDS),
      actor: user,
    });
    return { ...updated, amount: toNumber(updated.amount) };
  }

  async remove(user: AuthUser, id: string) {
    const trx = await this.getOwned(user, id);
    await this.prisma.transaction.delete({ where: { id } });
    await this.audit.log({
      action: AuditAction.DELETE,
      entityType: AuditEntity.TRANSACTION,
      entityId: id,
      entityLabel: trx.invoiceNumber,
      changes: snapshot({ ...trx, customer: trx.customer.company ?? trx.customer.name }, ['customer', ...TRX_FIELDS], 'from'),
      actor: user,
    });
    return { success: true };
  }

  private async getOwned(user: AuthUser, id: string) {
    const trx = await this.prisma.transaction.findUnique({ where: { id }, include: { customer: true } });
    if (!trx) throw new NotFoundException('Transaksi tidak ditemukan');
    assertOwner(user, trx.customer.ownerId);
    return trx;
  }

  /** Nomor invoice berurutan per bulan, contoh: INV-202612-0007 */
  private async nextInvoiceNumber() {
    const now = new Date();
    const prefix = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-`;
    const last = await this.prisma.transaction.findFirst({
      where: { invoiceNumber: { startsWith: prefix } },
      orderBy: { invoiceNumber: 'desc' },
    });
    const next = last ? Number(last.invoiceNumber.slice(prefix.length)) + 1 : 1;
    return prefix + String(next).padStart(4, '0');
  }
}
