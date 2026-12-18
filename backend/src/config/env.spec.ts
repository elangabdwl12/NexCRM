import { validateEnv } from './env.js';

describe('validateEnv', () => {
  it('menerima konfigurasi lengkap', () => {
    expect(() => validateEnv({ DATABASE_URL: 'postgresql://x', JWT_SECRET: 'a'.repeat(32) })).not.toThrow();
  });

  it('menolak JWT_SECRET pendek dan DATABASE_URL kosong', () => {
    expect(() => validateEnv({ JWT_SECRET: 'pendek' })).toThrow(/DATABASE_URL[\s\S]*JWT_SECRET/);
  });
});
