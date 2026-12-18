/**
 * Validasi environment variable saat aplikasi start.
 * Lebih baik server GAGAL start dengan pesan jelas daripada berjalan
 * dengan konfigurasi salah (misalnya JWT_SECRET kosong atau terlalu pendek).
 */
export function validateEnv(config: Record<string, unknown>) {
  const errors: string[] = [];

  if (!config.DATABASE_URL) errors.push('DATABASE_URL wajib diisi');

  const secret = String(config.JWT_SECRET ?? '');
  if (secret.length < 32) errors.push('JWT_SECRET wajib diisi, minimal 32 karakter acak');

  if (errors.length) {
    throw new Error(`Konfigurasi .env tidak valid:\n- ${errors.join('\n- ')}`);
  }
  return config;
}
