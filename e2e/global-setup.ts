/**
 * Dijalankan SEKALI sebelum semua test:
 * 1. buat database nexcrm_e2e jika belum ada,
 * 2. jalankan migrasi Prisma,
 * 3. isi ulang dengan data demo (seed) agar setiap run mulai dari data yang sama.
 */
import { execSync } from 'node:child_process';
import pg from 'pg';
import { BACKEND_DIR, E2E_DATABASE_URL } from './env.js';

export default async function globalSetup() {
  const url = new URL(E2E_DATABASE_URL);
  const dbName = url.pathname.slice(1);
  // Pengaman: seed MENGHAPUS semua data, jadi hanya boleh ke database yang namanya jelas untuk test.
  if (!/(e2e|test)/i.test(dbName)) throw new Error(`Menolak memakai database "${dbName}" untuk test e2e`);

  url.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (exists.rowCount === 0) await admin.query(`CREATE DATABASE "${dbName}"`);
  await admin.end();

  const env = { ...process.env, DATABASE_URL: E2E_DATABASE_URL, SEED_IF_EMPTY: 'false' };
  execSync('npx prisma migrate deploy', { cwd: BACKEND_DIR, env, stdio: 'inherit' });
  execSync('npx prisma db seed', { cwd: BACKEND_DIR, env, stdio: 'inherit' });
}
