import { describe, expect, it } from 'vitest';
import { normalizeEmail } from './fields.js';

describe('normalizeEmail', () => {
  it('mengubah ke huruf kecil dan membuang spasi', () => {
    expect(normalizeEmail('  Budi@Contoh.CO.ID ')).toBe('budi@contoh.co.id');
  });
  it('null berarti dikosongkan, undefined berarti tidak diubah', () => {
    expect(normalizeEmail(null)).toBeNull();
    expect(normalizeEmail(undefined)).toBeUndefined();
  });
});
