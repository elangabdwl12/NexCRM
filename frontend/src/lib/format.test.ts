import { formatMonth, formatRupiah, formatRupiahShort, timeAgo, toDateInput } from './format';
import { initials } from './utils';

describe('format', () => {
  it('memformat Rupiah', () => {
    expect(formatRupiah(15000000)).toBe('Rp 15.000.000');
  });

  it('memformat Rupiah ringkas', () => {
    expect(formatRupiahShort(634_000_000)).toBe('Rp 634 jt');
    expect(formatRupiahShort(1_250_000_000)).toBe('Rp 1,25 M');
    expect(formatRupiahShort(0)).toBe('Rp 0');
  });

  it('memformat bulan dan tanggal input', () => {
    expect(formatMonth('2026-12')).toBe('Des');
    expect(toDateInput(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('menghitung waktu relatif', () => {
    const now = new Date('2026-12-18T10:00:00Z');
    expect(timeAgo('2026-12-18T09:55:00Z', now)).toBe('5 menit yang lalu');
    expect(timeAgo('2026-12-18T09:59:50Z', now)).toBe('baru saja');
  });

  it('mengambil inisial nama', () => {
    expect(initials('Andi Pratama')).toBe('AP');
    expect(initials('sari')).toBe('S');
  });
});
