import { Logger } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service.js';
import { seedDemoData } from './demo-data.js';

/** Data demo dianggap basi jika reset terakhir lebih dari 25 jam lalu (jadwal harian + 1 jam toleransi). */
export const DEMO_MAX_AGE_MS = 25 * 60 * 60 * 1000;

export function isDemoStale(lastResetAt: Date | null, now = new Date()): boolean {
  if (!lastResetAt) return true;
  return now.getTime() - lastResetAt.getTime() > DEMO_MAX_AGE_MS;
}

let running: Promise<void> | null = null;
const logger = new Logger('DemoFreshness');

/**
 * Cadangan untuk Vercel Cron: jika reset harian terlewat (cron gagal/tidak terpanggil),
 * reset dijalankan saat ada pengunjung login. Hanya aktif di mode demo.
 * Akun demo dibuat ulang setiap reset, jadi waktu dibuatnya = waktu reset terakhir.
 * `running` mencegah dua login bersamaan menjalankan reset dua kali di server yang sama.
 */
export async function ensureFreshDemo(prisma: PrismaService): Promise<void> {
  if (process.env.DEMO_MODE !== 'true') return;
  if (running) return running;
  const first = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' }, select: { createdAt: true } });
  if (!isDemoStale(first?.createdAt ?? null)) return;

  running = seedDemoData(prisma)
    .then(() => logger.log('Data demo basi, di-reset saat login'))
    .finally(() => {
      running = null;
    });
  return running;
}
