import { presetRange } from './report-presets';

describe('presetRange', () => {
  const now = new Date(2026, 0, 15); // 15 Januari 2026

  it('bulan ini', () => expect(presetRange('this-month', now)).toEqual({ from: '2026-01-01', to: '2026-01-15' }));
  it('bulan lalu melewati pergantian tahun', () =>
    expect(presetRange('last-month', now)).toEqual({ from: '2025-12-01', to: '2025-12-31' }));
  it('3 bulan terakhir', () => expect(presetRange('last-3-months', now)).toEqual({ from: '2025-11-01', to: '2026-01-15' }));
  it('tahun ini', () => expect(presetRange('this-year', now)).toEqual({ from: '2026-01-01', to: '2026-01-15' }));
});
