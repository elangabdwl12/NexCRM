import { Injectable, NotFoundException } from '@nestjs/common';
import { LeadStage, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthUser } from '../common/decorators/current-user.decorator.js';
import { assertOwner, canSeeAll, ownerFilter } from '../common/utils/access.js';
import { toNumber } from '../common/utils/money.js';
import { CreateLeadDto, LeadQueryDto, UpdateLeadDto } from './dto/lead.dto.js';

const CLOSED: LeadStage[] = [LeadStage.WON, LeadStage.LOST];

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: AuthUser, query: LeadQueryDto) {
    const where: Prisma.LeadWhereInput = {
      ...ownerFilter(user),
      ...(query.stage ? { stage: query.stage } : {}),
      ...(query.ownerId && canSeeAll(user) ? { ownerId: query.ownerId } : {}),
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

    // Dua query dijalankan bersamaan: data per halaman dan total data.
    const [items, total] = await this.prisma.$transaction([
      this.prisma.lead.findMany({
        where,
        include: { owner: { select: { id: true, name: true } }, _count: { select: { activities: true } } },
        orderBy: { updatedAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      items: items.map((l) => ({ ...l, value: toNumber(l.value) })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  /** Data untuk papan kanban: semua lead dikelompokkan per tahap. */
  async board(user: AuthUser) {
    const leads = await this.prisma.lead.findMany({
      where: ownerFilter(user),
      include: { owner: { select: { id: true, name: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    return leads.map((l) => ({ ...l, value: toNumber(l.value) }));
  }

  async findOne(user: AuthUser, id: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true } },
        customer: { select: { id: true, name: true, company: true } },
        activities: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { date: 'desc' },
        },
      },
    });
    if (!lead) throw new NotFoundException('Lead tidak ditemukan');
    assertOwner(user, lead.ownerId);
    return { ...lead, value: toNumber(lead.value) };
  }

  async create(user: AuthUser, dto: CreateLeadDto) {
    const ownerId = canSeeAll(user) && dto.ownerId ? dto.ownerId : user.id;
    const lead = await this.prisma.lead.create({
      data: { ...dto, email: dto.email?.toLowerCase(), ownerId },
    });
    // Jika langsung dibuat dengan tahap WON/LOST, jalankan logika tahap.
    if (dto.stage && CLOSED.includes(dto.stage)) return this.updateStage(user, lead.id, dto.stage);
    return { ...lead, value: toNumber(lead.value) };
  }

  async update(user: AuthUser, id: string, dto: UpdateLeadDto) {
    const lead = await this.getOwned(user, id);
    const { stage, ownerId, ...rest } = dto;

    await this.prisma.lead.update({
      where: { id },
      data: {
        ...rest,
        email: rest.email?.toLowerCase(),
        // Sales tidak boleh memindahkan lead ke sales lain.
        ...(ownerId && canSeeAll(user) ? { ownerId } : {}),
      },
    });

    if (stage && stage !== lead.stage) return this.updateStage(user, id, stage);
    return this.findOne(user, id);
  }

  /**
   * Memindahkan lead ke tahap lain (dipakai papan kanban).
   * Aturan bisnis:
   * - WON  → lead otomatis dijadikan pelanggan (jika belum), closedAt diisi.
   * - LOST → closedAt diisi.
   * - tahap lain → closedAt dikosongkan (lead dibuka kembali).
   * Semuanya dijalankan dalam satu transaksi database: berhasil semua atau batal semua.
   */
  async updateStage(user: AuthUser, id: string, stage: LeadStage) {
    const lead = await this.getOwned(user, id);

    await this.prisma.$transaction(async (tx) => {
      let customerId = lead.customerId;

      if (stage === LeadStage.WON && !customerId) {
        const customer = await tx.customer.create({
          data: {
            name: lead.name,
            company: lead.company,
            email: lead.email,
            phone: lead.phone,
            ownerId: lead.ownerId,
          },
        });
        customerId = customer.id;
      }

      await tx.lead.update({
        where: { id },
        data: { stage, customerId, closedAt: CLOSED.includes(stage) ? new Date() : null },
      });
    });

    return this.findOne(user, id);
  }

  async remove(user: AuthUser, id: string) {
    await this.getOwned(user, id);
    await this.prisma.lead.delete({ where: { id } });
    return { success: true };
  }

  private async getOwned(user: AuthUser, id: string) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundException('Lead tidak ditemukan');
    assertOwner(user, lead.ownerId);
    return lead;
  }
}
