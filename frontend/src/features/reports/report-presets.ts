import { toDateInput } from '@/lib/format';

export type PresetKey = 'this-month' | 'last-month' | 'last-3-months' | 'this-year';

export const PRESETS: { key: PresetKey; label: string }[] = [
  { key: 'this-month', label: 'Bulan ini' },
  { key: 'last-month', label: 'Bulan lalu' },
  { key: 'last-3-months', label: '3 bulan terakhir' },
  { key: 'this-year', label: 'Tahun ini' },
];

/** Hitung tanggal awal & akhir dari pilihan cepat. Hasil dalam format YYYY-MM-DD. */
export function presetRange(key: PresetKey, now = new Date()): { from: string; to: string } {
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (key) {
    case 'this-month':
      return { from: toDateInput(new Date(y, m, 1)), to: toDateInput(now) };
    case 'last-month':
      return { from: toDateInput(new Date(y, m - 1, 1)), to: toDateInput(new Date(y, m, 0)) };
    case 'last-3-months':
      return { from: toDateInput(new Date(y, m - 2, 1)), to: toDateInput(now) };
    case 'this-year':
      return { from: toDateInput(new Date(y, 0, 1)), to: toDateInput(now) };
  }
}
