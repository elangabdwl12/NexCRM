// Konfigurasi Prisma CLI (dipakai oleh perintah `npx prisma ...`).
// Sejak Prisma 7, alamat database tidak lagi ditulis di schema.prisma,
// tetapi di sini, dibaca dari file .env.
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
