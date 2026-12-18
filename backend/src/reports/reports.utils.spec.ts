import { buildTrend, parseRange, previousRange, toCsv } from './reports.utils.js';

describe('utilitas laporan', () => {
  const now = new Date(2026, 11, 18);

  it('default rentang = awal bulan ini sampai hari ini', () => {
    const r = parseRange(undefined, undefined, now);
    expect(r.from).toEqual(new Date(2026, 11, 1));
    expect(r.to).toEqual(new Date(2026, 11, 19));
  });

  it('menolak rentang terbalik atau lebih dari setahun', () => {
    expect(() => parseRange('2026-12-10', '2026-12-01')).toThrow('Tanggal awal');
    expect(() => parseRange('2024-01-01', '2026-01-01')).toThrow('maksimal 1 tahun');
  });

  it('menghitung periode sebelumnya', () => {
    const prev = previousRange(parseRange('2026-12-01', '2026-12-10'));
    expect(prev.from).toEqual(new Date(2026, 10, 21));
    expect(prev.to).toEqual(new Date(2026, 11, 1));
  });

  it('tren harian untuk rentang pendek', () => {
    const t = buildTrend([{ date: new Date(2026, 11, 2, 15), amount: 100 }], parseRange('2026-12-01', '2026-12-03'));
    expect(t.granularity).toBe('day');
    expect(t.points).toEqual([
      { period: '2026-12-01', revenue: 0 },
      { period: '2026-12-02', revenue: 100 },
      { period: '2026-12-03', revenue: 0 },
    ]);
  });

  it('tren bulanan untuk rentang panjang', () => {
    const t = buildTrend(
      [
        { date: new Date(2026, 9, 5), amount: 50 },
        { date: new Date(2026, 9, 20), amount: 25 },
      ],
      parseRange('2026-09-01', '2026-12-18'),
    );
    expect(t.granularity).toBe('month');
    expect(t.points.map((p) => p.period)).toEqual(['2026-09', '2026-10', '2026-11', '2026-12']);
    expect(t.points[1]!.revenue).toBe(75);
  });

  it('membuat CSV yang aman', () => {
    const csv = toCsv([
      ['Nama', 'Jumlah'],
      ['PT "Maju", Tbk', 1000],
      ['=HYPERLINK("x")', null],
    ]);
    expect(csv).toBe('\uFEFFNama,Jumlah\r\n"PT ""Maju"", Tbk",1000\r\n"\'=HYPERLINK(""x"")",');
  });
});
