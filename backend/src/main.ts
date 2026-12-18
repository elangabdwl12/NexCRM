import 'dotenv/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter.js';

/**
 * Titik awal aplikasi backend.
 * Jalankan dengan: npm run start:dev
 */
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Helmet menambahkan header keamanan HTTP (misal mencegah halaman dimuat di iframe situs lain).
  app.use(helmet());
  // cookie-parser membaca cookie (token login) dari request.
  app.use(cookieParser());
  // Saat di-deploy di belakang proxy, IP asli pengguna ada di header X-Forwarded-For.
  // TRUST_PROXY = jumlah proxy di depan server, atau "true" untuk mempercayai semua proxy (demo di Vercel).
  // Dibutuhkan agar rate limiting menghitung per pengguna, bukan per proxy.
  const trustProxy = process.env.TRUST_PROXY ?? '1';
  app.set('trust proxy', trustProxy === 'true' ? true : Number(trustProxy));
  // Respons API berisi data pribadi: jangan pernah disimpan di cache browser atau CDN.
  app.use((_req: unknown, res: { setHeader(k: string, v: string): void }, next: () => void) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Semua endpoint diawali /api, contoh: /api/leads
  app.setGlobalPrefix('api');

  // CORS: izinkan frontend (localhost:5173) memanggil API ini.
  // credentials: true → browser boleh mengirim cookie ke API.
  app.enableCors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:5173', credentials: true });

  // Validasi input otomatis untuk semua DTO.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // buang field yang tidak ada di DTO
      forbidNonWhitelisted: true, // tolak request yang mengirim field asing
      transform: true, // ubah tipe otomatis, contoh "2" → 2 pada query
    }),
  );

  // Ubah error database (misal data duplikat) menjadi pesan yang rapi.
  app.useGlobalFilters(new PrismaExceptionFilter());

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  Logger.log(`NexCRM API berjalan di http://localhost:${port}/api`, 'Bootstrap');
}
bootstrap();
