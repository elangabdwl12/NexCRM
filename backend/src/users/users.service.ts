import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditAction, AuditEntity } from '../generated/prisma/client.js';
import { AuditService } from '../audit/audit.service.js';
import { diffChanges } from '../audit/audit.utils.js';
import { AuthUser } from '../common/decorators/current-user.decorator.js';
import { passwordChangedNow } from '../auth/auth.service.js';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto.js';

// Kolom yang aman dikirim ke frontend (passwordHash TIDAK pernah dikirim).
const publicFields = { id: true, name: true, email: true, role: true, isActive: true, createdAt: true };

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  findAll() {
    return this.prisma.user.findMany({
      select: { ...publicFields, _count: { select: { leads: true, customers: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Daftar singkat untuk pilihan "pemilik" di form (semua role boleh). */
  options() {
    return this.prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, role: true },
      orderBy: { name: 'asc' },
    });
  }

  async create(dto: CreateUserDto, actor: AuthUser) {
    const email = dto.email.toLowerCase();
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException('Email sudah dipakai');

    const created = await this.prisma.user.create({
      data: {
        name: dto.name,
        email,
        role: dto.role,
        // Password tidak disimpan apa adanya, tetapi di-hash dengan bcrypt.
        passwordHash: await bcrypt.hash(dto.password, 10),
      },
      select: publicFields,
    });
    await this.audit.log({
      action: AuditAction.CREATE,
      entityType: AuditEntity.USER,
      entityId: created.id,
      entityLabel: created.name,
      changes: [
        { field: 'email', from: null, to: created.email },
        { field: 'role', from: null, to: created.role },
      ],
      actor,
    });
    return created;
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthUser) {
    const currentUserId = actor.id;
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User tidak ditemukan');
    if (id === currentUserId && (dto.isActive === false || (dto.role && dto.role !== user.role))) {
      throw new BadRequestException('Anda tidak bisa menonaktifkan atau mengubah role akun sendiri');
    }

    const { password, ...rest } = dto;
    const updated = await this.prisma.user.update({
      where: { id },
      data: { ...rest, // Reset password oleh Admin juga membatalkan semua sesi lama pengguna tersebut.
        ...(password ? { passwordHash: await bcrypt.hash(password, 10), passwordChangedAt: passwordChangedNow() } : {}) },
      select: publicFields,
    });
    const changes = diffChanges(user, updated, ['name', 'role', 'isActive']);
    // Password tidak pernah dicatat nilainya, hanya fakta bahwa password direset.
    if (password) changes.push({ field: 'password', from: null, to: 'RESET' });
    await this.audit.log({
      action: AuditAction.UPDATE,
      entityType: AuditEntity.USER,
      entityId: id,
      entityLabel: updated.name,
      changes,
      actor,
    });
    return updated;
  }
}
