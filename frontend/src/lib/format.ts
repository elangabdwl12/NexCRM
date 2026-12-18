/** Format angka ke Rupiah: 15000000 → "Rp 15.000.000" */
export function formatRupiah(value: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
    .format(value)
    .replace(/\u00a0/g, ' ');
}

/** Format ringkas untuk KPI dan grafik: 1250000000 → "Rp 1,25 M", 634000000 → "Rp 634 jt" */
export function formatRupiahShort(value: number) {
  const abs = Math.abs(value);
  const fmt = (n: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n);
  if (abs >= 1e12) return `Rp ${fmt(value / 1e12)} T`;
  if (abs >= 1e9) return `Rp ${fmt(value / 1e9)} M`;
  if (abs >= 1e6) return `Rp ${fmt(value / 1e6)} jt`;
  if (abs >= 1e3) return `Rp ${fmt(value / 1e3)} rb`;
  return `Rp ${fmt(value)}`;
}

/** "2026-12-18T..." → "18 Des 2026" */
export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value));
}

/** "2026-12" → "Des" */
export function formatMonth(key: string) {
  const [y, m] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(new Date(y!, m! - 1, 1));
}

/** Waktu relatif: "5 menit lalu", "3 hari lalu" */
export function timeAgo(value: string | Date, now: Date = new Date()) {
  const diff = (now.getTime() - new Date(value).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat('id-ID', { numeric: 'auto' });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs) return rtf.format(-Math.round(diff / secs), unit);
  }
  return 'baru saja';
}

/** Date → "YYYY-MM-DD" untuk <input type="date"> */
export function toDateInput(value: string | Date) {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
