import { BadRequestException } from '@nestjs/common';

/**
 * Fungsi murni (tanpa database) untuk halaman Laporan.
 * Dipisah dari service agar mudah dites.
 */

const DAY = 24 * 60 * 60 * 1000;

export interface DateRange {
  from: Date; // awal hari pertama (inklusif)
  to: Date; // awal hari SETELAH hari terakhir (eksklusif)
}

/** "2026-12-05" → Date jam 00:00 waktu lokal server. */
function parseDay(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y!, m! - 1, d!);
}

/**
 * Ubah query ?from=YYYY-MM-DD&to=YYYY-MM-DD menjadi rentang tanggal.
 * Default: awal bulan ini sampai hari ini. Maksimal 366 hari.
 */
export function parseRange(from: string | undefined, to: string | undefined, now = new Date()): DateRange {
  const start = from ? parseDay(from) : new Date(now.getFullYear(), now.getMonth(), 1);
  const endDay = to ? parseDay(to) : new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(endDay.getFullYear(), endDay.getMonth(), endDay.getDate() + 1);

  if (start >= end) throw new BadRequestException('Tanggal awal harus sebelum tanggal akhir');
  if ((end.getTime() - start.getTime()) / DAY > 366) {
    throw new BadRequestException('Rentang laporan maksimal 1 tahun');
  }
  return { from: start, to: end };
}

/** Periode sebelumnya dengan panjang yang sama, untuk perbandingan. */
export function previousRange({ from, to }: DateRange): DateRange {
  const length = to.getTime() - from.getTime();
  return { from: new Date(from.getTime() - length), to: from };
}

const pad = (n: number) => String(n).padStart(2, '0');
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/**
 * Data grafik tren pendapatan.
 * Rentang ≤ 62 hari dikelompokkan per hari, lebih panjang per bulan.
 * Hari/bulan tanpa transaksi tetap muncul dengan nilai 0 agar grafik tidak bolong.
 */
export function buildTrend(rows: { date: Date; amount: number }[], range: DateRange) {
  const days = Math.round((range.to.getTime() - range.from.getTime()) / DAY);
  const granularity: 'day' | 'month' = days <= 62 ? 'day' : 'month';
  const keyOf = granularity === 'day' ? dayKey : monthKey;

  const buckets = new Map<string, number>();
  const cursor = new Date(range.from);
  while (cursor < range.to) {
    buckets.set(keyOf(cursor), 0);
    if (granularity === 'day') cursor.setDate(cursor.getDate() + 1);
    else cursor.setMonth(cursor.getMonth() + 1, 1);
  }
  for (const row of rows) {
    const key = keyOf(row.date);
    if (buckets.has(key)) buckets.set(key, buckets.get(key)! + row.amount);
  }
  return { granularity, points: [...buckets.entries()].map(([period, revenue]) => ({ period, revenue })) };
}

/**
 * Ubah tabel menjadi teks CSV.
 * - Nilai yang mengandung koma, kutip, atau baris baru dibungkus tanda kutip.
 * - Sel yang diawali = + - @ diberi tanda ' di depan agar tidak dijalankan
 *   sebagai rumus oleh Excel (mencegah "CSV injection").
 * - Diawali BOM (\uFEFF) agar Excel membaca huruf dengan benar.
 */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const escape = (value: string | number | null | undefined) => {
    if (value === null || value === undefined) return '';
    let text = String(value);
    if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return '\uFEFF' + rows.map((r) => r.map(escape).join(',')).join('\r\n');
}
