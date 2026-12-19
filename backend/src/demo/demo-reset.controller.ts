import { Controller, ForbiddenException, Get, Headers, HttpCode, Logger } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { Public } from '../common/decorators/public.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { seedDemoData } from './demo-data.js';

/**
 * Reset data demo online setiap hari.
 * Vercel Cron memanggil GET /api/cron/reset-demo sekali sehari (lihat backend/vercel.json)
 * dan otomatis mengirim header "Authorization: Bearer <CRON_SECRET>".
 *
 * Pengaman:
 * - hanya berjalan jika DEMO_MODE=true (tidak pernah menghapus data di laptop / server asli),
 * - wajib membawa CRON_SECRET yang benar, jadi pengunjung tidak bisa memicunya.
 */
export function isAuthorizedCron(authorization: string | undefined, env: NodeJS.ProcessEnv = process.env) {
  if (env.DEMO_MODE !== 'true') return false;
  const secret = env.CRON_SECRET;
  if (!secret || !authorization) return false;
  // Bandingkan dengan waktu konstan agar secret tidak bisa ditebak dari lama respons.
  const a = Buffer.from(authorization);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

@Controller('cron')
export class DemoResetController {
  private readonly logger = new Logger(DemoResetController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('reset-demo')
  @HttpCode(200)
  async reset(@Headers('authorization') authorization?: string) {
    if (!isAuthorizedCron(authorization)) throw new ForbiddenException();
    await seedDemoData(this.prisma);
    this.logger.log('Data demo berhasil di-reset');
    return { message: 'Data demo di-reset' };
  }
}
