import 'dotenv/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';

/**
 * Titik awal aplikasi backend.
 * Jalankan dengan: npm run start:dev
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Semua endpoint diawali /api, contoh: /api/leads
  app.setGlobalPrefix('api');

  // CORS: izinkan frontend (localhost:5173) memanggil API ini.
  app.enableCors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:5173' });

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
