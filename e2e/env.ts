/**
 * Alamat database khusus test end-to-end.
 * Diambil dari DATABASE_URL di backend/.env, tetapi nama database diganti menjadi "nexcrm_e2e".
 * Jadi test TIDAK PERNAH menyentuh database utama (nexcrm) yang kamu pakai sehari-hari.
 */
import { parse } from 'dotenv';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const BACKEND_DIR = fileURLToPath(new URL('../backend', import.meta.url));
export const FRONTEND_DIR = fileURLToPath(new URL('../frontend', import.meta.url));

// Di GitHub Actions tidak ada file .env: nilainya datang dari environment variable workflow.
const envFile = `${BACKEND_DIR}/.env`;
const backendEnv: Record<string, string> = existsSync(envFile) ? parse(readFileSync(envFile)) : {};
export const E2E_DB_NAME = 'nexcrm_e2e';

function e2eDatabaseUrl() {
  const url = new URL(process.env.E2E_DATABASE_URL ?? backendEnv.DATABASE_URL ?? '');
  if (!process.env.E2E_DATABASE_URL) url.pathname = `/${E2E_DB_NAME}`;
  return url.toString();
}
export const E2E_DATABASE_URL = e2eDatabaseUrl();

export const API_PORT = 3101;
export const WEB_PORT = 5174;
export const JWT_SECRET = process.env.JWT_SECRET ?? backendEnv.JWT_SECRET;
