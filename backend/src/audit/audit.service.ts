import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { AuditAction, AuditEntity, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthUser } from '../common/decorators/current-user.decorator.js';
import { assertOwner } from '../common/utils/access.js';
import { FieldChange, maskIp } from './audit.utils.js';
import { AuditQueryDto } from './dto/audit.dto.js';

export interface AuditEntry {
  action: AuditAction;
  entityType: AuditEntity;
  entityId?: string | null;
  entityLabel: string;
  changes?: FieldChange[];
  /** Siapa pelakunya. null untuk login gagal (orangnya belum diketahui). */
  actor: Pick<AuthUser, 'id' | 'name'> | null;
  ip?: string | null;
}

const actorSelect = { select: { id: true, name: true, role: true } } as const;

/**
 * AuditService mencatat dan membaca audit log.
 * Dipanggil oleh service lain (leads, customers, dst.) setelah data berhasil diubah.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Simpan satu catatan. UPDATE tanpa perubahan nyata dilewati (tidak ada yang perlu dicatat).
   * Jika penyimpanan log gagal, aksi utama TIDAK dibatalkan: errornya hanya ditulis ke log server.
   * (Pilihan ini membuat aplikasi tetap jalan; aplikasi bank biasanya memilih sebaliknya.)
   */
  async log(entry: AuditEntry): Promise<void> {
    if (entry.action === AuditAction.UPDATE && entry.changes && entry.changes.length === 0) return;
    try {
      await this.prisma.auditLog.create({
        data: {
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId ?? null,
          entityLabel: entry.entityLabel,
          changes: entry.changes?.length ? (entry.changes as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
          actorId: entry.actor?.id ?? null,
          actorName: entry.actor?.name ?? 'Tidak dikenal',
          // Di demo online IP disamarkan, karena semua pengunjung bisa membuka Riwayat.
          ip: process.env.DEMO_MODE === 'true' ? maskIp(entry.ip) : (entry.ip ?? null),
        },
      });
    } catch (err) {
      this.logger.error(`Gagal menyimpan audit log: ${(err as Error).message}`);
    }
  }

  /** Halaman Riwayat (Admin & Manajer): semua catatan, terbaru dulu, bisa difilter. */
  async findAll(query: AuditQueryDto) {
    const where: Prisma.AuditLogWhereInput = {
      ...(query.entityType ? { entityType: query.entityType } : {}),
      ...(query.action ? { action: query.action } : {}),
      ...(query.actorId ? { actorId: query.actorId } : {}),
      ...(query.search ? { entityLabel: { contains: query.search, mode: 'insensitive' } } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        include: { actor: actorSelect },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  /**
   * Riwayat satu lead/pelanggan (panel di halaman detail).
   * Sales hanya boleh melihat riwayat data miliknya sendiri.
   */
  async forEntity(user: AuthUser, entityType: 'LEAD' | 'CUSTOMER', entityId: string) {
    if (entityType === 'LEAD') {
      const lead = await this.prisma.lead.findUnique({ where: { id: entityId }, select: { ownerId: true } });
      if (!lead) throw new NotFoundException('Lead tidak ditemukan');
      assertOwner(user, lead.ownerId);
    } else {
      const customer = await this.prisma.customer.findUnique({ where: { id: entityId }, select: { ownerId: true } });
      if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');
      assertOwner(user, customer.ownerId);
    }
    return this.prisma.auditLog.findMany({
      where: { entityType, entityId },
      include: { actor: actorSelect },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }
}
