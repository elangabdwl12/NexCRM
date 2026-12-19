import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AuditEntity, Prisma } from '../generated/prisma/client.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthUser } from '../common/decorators/current-user.decorator.js';
import { assertOwner, canSeeAll } from '../common/utils/access.js';
import { ActivityQueryDto, CreateActivityDto } from './dto/activity.dto.js';

@Injectable()
export class ActivitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll(user: AuthUser, query: ActivityQueryDto) {
    const where: Prisma.ActivityWhereInput = {
      ...(canSeeAll(user) ? {} : { userId: user.id }),
      ...(query.type ? { type: query.type } : {}),
      ...(query.leadId ? { leadId: query.leadId } : {}),
      ...(query.customerId ? { customerId: query.customerId } : {}),
      ...(query.search ? { subject: { contains: query.search, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.activity.findMany({
        where,
        include: {
          user: { select: { id: true, name: true } },
          lead: { select: { id: true, name: true, company: true } },
          customer: { select: { id: true, name: true, company: true } },
        },
        orderBy: { date: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.activity.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async create(user: AuthUser, dto: CreateActivityDto) {
    if (!dto.leadId && !dto.customerId) {
      throw new BadRequestException('Aktivitas harus terkait ke lead atau pelanggan');
    }

    // Pastikan user berhak atas lead/pelanggan yang dipilih.
    if (dto.leadId) {
      const lead = await this.prisma.lead.findUnique({ where: { id: dto.leadId } });
      if (!lead) throw new NotFoundException('Lead tidak ditemukan');
      assertOwner(user, lead.ownerId);
    }
    if (dto.customerId) {
      const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
      if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');
      assertOwner(user, customer.ownerId);
    }

    const activity = await this.prisma.activity.create({
      data: { ...dto, date: dto.date ? new Date(dto.date) : new Date(), userId: user.id },
      include: { user: { select: { id: true, name: true } } },
    });
    await this.audit.log({
      action: AuditAction.CREATE,
      entityType: AuditEntity.ACTIVITY,
      entityId: activity.id,
      entityLabel: activity.subject,
      changes: [{ field: 'type', from: null, to: activity.type }],
      actor: user,
    });
    return activity;
  }

  async remove(user: AuthUser, id: string) {
    const activity = await this.prisma.activity.findUnique({ where: { id } });
    if (!activity) throw new NotFoundException('Aktivitas tidak ditemukan');
    assertOwner(user, activity.userId);
    await this.prisma.activity.delete({ where: { id } });
    await this.audit.log({
      action: AuditAction.DELETE,
      entityType: AuditEntity.ACTIVITY,
      entityId: id,
      entityLabel: activity.subject,
      changes: [{ field: 'type', from: activity.type, to: null }],
      actor: user,
    });
    return { success: true };
  }
}
