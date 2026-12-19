import { diffChanges, maskIp, normalize, snapshot } from './audit.utils.js';

describe('audit utils', () => {
  it('hanya mencatat field yang benar-benar berubah', () => {
    const before = { name: 'Andi', stage: 'NEW', value: 10 };
    const after = { name: 'Andi', stage: 'WON', value: 10 };
    expect(diffChanges(before, after, ['name', 'stage', 'value'])).toEqual([{ field: 'stage', from: 'NEW', to: 'WON' }]);
  });

  it('tidak ada perubahan → daftar kosong', () => {
    expect(diffChanges({ a: 1 }, { a: 1 }, ['a'])).toEqual([]);
  });

  it('menormalkan Date dan Decimal agar bisa disimpan sebagai JSON', () => {
    expect(normalize(new Date('2026-12-19T00:00:00Z'))).toBe('2026-12-19T00:00:00.000Z');
    expect(normalize({ toNumber: () => 1500 })).toBe(1500);
    expect(normalize(undefined)).toBeNull();
  });

  it('perubahan Decimal dengan nilai sama tidak dianggap berubah', () => {
    const d = (n: number) => ({ toNumber: () => n });
    expect(diffChanges({ value: d(5) }, { value: d(5) }, ['value'])).toEqual([]);
    expect(diffChanges({ value: d(5) }, { value: d(7) }, ['value'])).toEqual([{ field: 'value', from: 5, to: 7 }]);
  });

  it('snapshot melewati nilai kosong', () => {
    expect(snapshot({ name: 'PT A', email: null, phone: '' }, ['name', 'email', 'phone'], 'to')).toEqual([
      { field: 'name', from: null, to: 'PT A' },
    ]);
  });

  it('menyamarkan IP (untuk demo online)', () => {
    expect(maskIp('36.72.15.201')).toBe('36.72.x.x');
    expect(maskIp('::ffff:10.1.2.3')).toBe('10.1.x.x');
    expect(maskIp('2001:db8:85a3::8a2e:370:7334')).toBe('2001:db8:…');
    expect(maskIp(null)).toBeNull();
  });
});
