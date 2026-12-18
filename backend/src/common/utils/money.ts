import { Prisma } from '../../generated/prisma/client.js';

/**
 * Kolom uang memakai tipe Decimal agar tidak ada error pembulatan
 * (angka pecahan float tidak cocok untuk uang).
 * Untuk dikirim sebagai JSON, Decimal diubah ke number biasa.
 */
export function toNumber(value: Prisma.Decimal | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return typeof value === 'number' ? value : value.toNumber();
}
