import { conversionRate, groupByMonth, monthKey, percentChange, startOfMonth } from './dashboard.utils.js';

describe('perhitungan dashboard', () => {
  it('menghitung persentase perubahan', () => {
    expect(percentChange(120, 100)).toBe(20);
    expect(percentChange(80, 100)).toBe(-20);
    expect(percentChange(0, 0)).toBe(0);
    expect(percentChange(50, 0)).toBeNull();
  });

  it('menghitung tingkat konversi', () => {
    expect(conversionRate(3, 1)).toBe(75);
    expect(conversionRate(0, 0)).toBe(0);
    expect(conversionRate(1, 2)).toBe(33.3);
  });

  it('menghitung awal bulan lintas tahun', () => {
    expect(monthKey(startOfMonth(new Date(2026, 0, 15), -1))).toBe('2025-12');
  });

  it('mengelompokkan pendapatan per bulan', () => {
    const now = new Date(2026, 11, 18);
    const result = groupByMonth(
      [
        { date: new Date(2026, 11, 2), amount: 100 },
        { date: new Date(2026, 11, 9), amount: 50 },
        { date: new Date(2026, 9, 1), amount: 70 },
        { date: new Date(2025, 0, 1), amount: 999 }, // di luar rentang, diabaikan
      ],
      now,
      3,
    );
    expect(result).toEqual([
      { month: '2026-10', revenue: 70 },
      { month: '2026-11', revenue: 0 },
      { month: '2026-12', revenue: 150 },
    ]);
  });
});
