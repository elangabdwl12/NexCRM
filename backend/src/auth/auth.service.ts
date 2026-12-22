import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditAction, AuditEntity } from '../generated/prisma/client.js';
import { AuditService } from '../audit/audit.service.js';
import { ensureFreshDemo } from '../demo/demo-freshness.js';
import { LoginDto } from './dto/login.dto.js';
import { ChangePasswordDto, UpdateProfileDto } from './dto/profile.dto.js';

/**
 * Hash palsu untuk email yang tidak terdaftar. bcrypt tetap dijalankan agar waktu respons
 * sama dengan email terdaftar; jika tidak, penyerang bisa menebak email mana yang ada dari kecepatan respons.
 */
const DUMMY_HASH = bcrypt.hashSync('nexcrm-dummy-password', 10);

const profileFields = { id: true, name: true, email: true, role: true, isActive: true, createdAt: true };

/**
 * Waktu "password diganti" dibulatkan ke detik, karena waktu pembuatan token (iat)
 * di JWT juga dalam detik. Dengan begitu token baru yang dibuat di detik yang sama tetap sah.
 */
export function passwordChangedNow() {
  return new Date(Math.floor(Date.now() / 1000) * 1000);
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Alur login:
   * 1. Cari user berdasarkan email.
   * 2. Bandingkan password dengan hash di database (bcrypt).
   * 3. Jika cocok, buat token JWT berisi id, email, nama, dan role.
   */
  async login(dto: LoginDto) {
    // Demo online: pastikan data sudah di-reset hari ini (cadangan jika cron harian terlewat).
    await ensureFreshDemo(this.prisma);
    const email = dto.email.toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    // Pesan sengaja dibuat sama agar penyerang tidak tahu email mana yang terdaftar.
    const invalid = new UnauthorizedException('Email atau password salah');
    // Login gagal dicatat (tanpa password!) agar percobaan menebak password terlihat di Riwayat.
    const fail = async () => {
      await this.audit.log({
        action: AuditAction.LOGIN_FAILED,
        entityType: AuditEntity.USER,
        entityId: user?.id ?? null,
        entityLabel: email,
        actor: null,
      });
      return invalid;
    };
    const match = await bcrypt.compare(dto.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !user.isActive || !match) throw await fail();

    await this.audit.log({
      action: AuditAction.LOGIN,
      entityType: AuditEntity.USER,
      entityId: user.id,
      entityLabel: user.name,
      actor: user,
    });

    return {
      accessToken: await this.signToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }

  signToken(user: { id: string; email: string; name: string; role: string }) {
    return this.jwt.signAsync({ sub: user.id, email: user.email, name: user.name, role: user.role });
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: profileFields });
    if (!user || !user.isActive) throw new UnauthorizedException();
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const before = await this.prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { name: dto.name.trim() },
      select: profileFields,
    });
    await this.audit.log({
      action: AuditAction.UPDATE,
      entityType: AuditEntity.USER,
      entityId: userId,
      entityLabel: updated.name,
      changes: before && before.name !== updated.name ? [{ field: 'name', from: before.name, to: updated.name }] : [],
      actor: updated,
    });
    return updated;
  }

  /**
   * Ganti password:
   * - password lama wajib benar (mencegah orang lain mengganti password
   *   jika laptop ditinggal dalam keadaan login),
   * - passwordChangedAt diisi, sehingga semua token lama (sesi di perangkat lain) tidak berlaku lagi.
   * Mengembalikan token baru agar sesi saat ini tetap login.
   */
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const match = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!match) throw new BadRequestException('Password lama salah');
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('Password baru harus berbeda dari password lama');
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await bcrypt.hash(dto.newPassword, 10), passwordChangedAt: passwordChangedNow() },
    });
    await this.audit.log({
      action: AuditAction.UPDATE,
      entityType: AuditEntity.USER,
      entityId: userId,
      entityLabel: updated.name,
      changes: [{ field: 'password', from: null, to: 'CHANGED' }],
      actor: updated,
    });
    return this.signToken(updated);
  }
}
