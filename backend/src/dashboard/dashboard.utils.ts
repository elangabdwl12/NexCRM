/**
 * Fungsi perhitungan murni (tanpa database) untuk dashboard.
 * Dipisah agar mudah diuji dengan unit test.
 */

/** Persentase perubahan dari nilai sebelumnya. Contoh: 100 → 120 = 20 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null; // null = tidak bisa dibandingkan
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** Tingkat konversi lead: deal / (deal + gagal), dalam persen. */
export function conversionRate(won: number, lost: number): number {
  const closed = won + lost;
  return closed === 0 ? 0 : Math.round((won / closed) * 1000) / 10;
}

/** Awal bulan, `offset` bulan dari tanggal acuan (0 = bulan ini, -1 = bulan lalu). */
export function startOfMonth(date: Date, offset = 0): Date {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
}

/** Kunci bulan dalam format "YYYY-MM". */
export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** Kelompokkan nominal per bulan, untuk N bulan terakhir (urut dari yang terlama). */
export function groupByMonth(rows: { date: Date; amount: number }[], now: Date, months: number) {
  const buckets = new Map<string, number>();
  for (let i = months - 1; i >= 0; i--) buckets.set(monthKey(startOfMonth(now, -i)), 0);
  for (const row of rows) {
    const key = monthKey(row.date);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + row.amount);
  }
  return [...buckets.entries()].map(([month, revenue]) => ({ month, revenue }));
}
