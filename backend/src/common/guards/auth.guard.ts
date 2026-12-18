import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { AuthUser } from '../decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AUTH_COOKIE } from '../../auth/auth.cookie.js';

/**
 * Guard = "satpam" yang dijalankan SEBELUM controller.
 * Dipasang global di app.module.ts, jadi semua endpoint terlindungi
 * kecuali yang diberi @Public().
 *
 * Langkah pemeriksaan:
 * 1. Ambil token dari cookie httpOnly (browser) atau header Authorization: Bearer (alat seperti Postman).
 * 2. Periksa tanda tangan dan masa berlaku token.
 * 3. Cek user di database: masih aktif? password diganti setelah token dibuat?
 *    Role juga diambil dari database, jadi perubahan role oleh Admin langsung berlaku.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const token = this.extractToken(request);
    if (!token) throw new UnauthorizedException('Silakan login terlebih dahulu');

    let payload: { sub: string; iat: number };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Sesi tidak valid atau sudah berakhir');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, isActive: true, passwordChangedAt: true },
    });
    if (!user || !user.isActive) throw new UnauthorizedException('Akun tidak aktif');
    if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime()) {
      throw new UnauthorizedException('Password sudah diganti, silakan login ulang');
    }

    request.user = { id: user.id, email: user.email, name: user.name, role: user.role };
    return true;
  }

  private extractToken(request: Request): string | undefined {
    const fromCookie = request.cookies?.[AUTH_COOKIE] as string | undefined;
    if (fromCookie) return fromCookie;
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
