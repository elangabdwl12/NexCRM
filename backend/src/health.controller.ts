import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator.js';
import { PrismaService } from './prisma/prisma.service.js';

/**
 * Endpoint sederhana untuk mengecek server hidup: GET /api/health
 * Di demo online juga menampilkan kapan data demo terakhir di-reset, supaya mudah
 * memastikan Vercel Cron benar-benar berjalan tanpa harus membuka log server.
 * (Akun demo dibuat ulang setiap reset, jadi waktu dibuatnya = waktu reset terakhir.)
 */
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async check() {
    const result: { status: string; time: string; demoResetAt?: string | null } = {
      status: 'ok',
      time: new Date().toISOString(),
    };
    if (process.env.DEMO_MODE === 'true') {
      const first = await this.prisma.user.findFirst({ orderBy: { createdAt: 'asc' }, select: { createdAt: true } });
      result.demoResetAt = first?.createdAt.toISOString() ?? null;
    }
    return result;
  }
}
