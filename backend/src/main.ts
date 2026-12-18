import { Logger } from '@nestjs/common';
import { createApp } from './app.factory.js';

/**
 * Titik awal backend saat dijalankan sebagai server biasa (laptop / VPS).
 * Jalankan dengan: npm run start:dev
 */
async function bootstrap() {
  const app = await createApp();
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  Logger.log(`NexCRM API berjalan di http://localhost:${port}/api`, 'Bootstrap');
}
bootstrap();
