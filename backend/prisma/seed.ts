/**
 * Seed = mengisi database dengan data contoh agar aplikasi langsung bisa dicoba.
 * Jalankan: npm run db:seed
 * PERINGATAN: script ini MENGHAPUS semua data lama terlebih dahulu.
 * Isi datanya ada di src/demo/demo-data.ts (dipakai juga untuk reset harian demo online).
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { seedDemoData } from '../src/demo/demo-data.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  // Di server demo, seed dijalankan setiap deploy. SEED_IF_EMPTY=true mencegah data
  // yang sudah ada terhapus: seed hanya berjalan jika database masih kosong.
  if (process.env.SEED_IF_EMPTY === 'true' && (await prisma.user.count()) > 0) {
    console.log('Database sudah berisi data, seed dilewati.');
    return;
  }
  await seedDemoData(prisma);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
