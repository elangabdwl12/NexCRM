import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from './app.factory.js';

/**
 * Titik masuk untuk Vercel (serverless).
 * Di Vercel tidak ada server yang terus menyala: setiap request memanggil fungsi ini.
 * Aplikasi NestJS dibuat sekali lalu disimpan (cache), sehingga request berikutnya cepat.
 */
type Handler = (req: IncomingMessage, res: ServerResponse) => void;
let handler: Promise<Handler> | undefined;

async function build(): Promise<Handler> {
  const app = await createApp();
  await app.init();
  return app.getHttpAdapter().getInstance() as Handler;
}

export default async function vercelHandler(req: IncomingMessage, res: ServerResponse) {
  handler ??= build();
  (await handler)(req, res);
}
