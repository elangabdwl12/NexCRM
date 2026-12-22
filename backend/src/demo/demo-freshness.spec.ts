import { describe, expect, it } from 'vitest';
import { isDemoStale } from './demo-freshness.js';

const now = new Date('2026-12-22T10:00:00Z');

describe('isDemoStale', () => {
  it('belum basi jika reset kurang dari 25 jam lalu', () => {
    expect(isDemoStale(new Date('2026-12-21T20:00:00Z'), now)).toBe(false);
  });
  it('basi jika reset harian terlewat', () => {
    expect(isDemoStale(new Date('2026-12-19T05:36:00Z'), now)).toBe(true);
  });
  it('basi jika belum pernah ada data', () => {
    expect(isDemoStale(null, now)).toBe(true);
  });
});
