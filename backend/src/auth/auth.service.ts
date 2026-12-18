import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Alur login:
   * 1. Cari user berdasarkan email.
   * 2. Bandingkan password dengan hash di database (bcrypt).
   * 3. Jika cocok, buat token JWT berisi id, email, nama, dan role.
   */
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });

    // Pesan sengaja dibuat sama agar penyerang tidak tahu email mana yang terdaftar.
    const invalid = new UnauthorizedException('Email atau password salah');
    if (!user || !user.isActive) throw invalid;

    const match = await bcrypt.compare(dto.password, user.passwordHash);
    if (!match) throw invalid;

    const payload = { sub: user.id, email: user.email, name: user.name, role: user.role };
    const accessToken = await this.jwt.signAsync(payload);

    return {
      accessToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });
    if (!user || !user.isActive) throw new UnauthorizedException();
    return user;
  }
}
