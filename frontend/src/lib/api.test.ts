import { describe, expect, it } from 'vitest';
import { clean, forUpdate } from './api';

describe('payload form', () => {
  it('clean (tambah) membuang kolom kosong', () => {
    expect(clean({ name: 'Budi', email: '', phone: undefined })).toEqual({ name: 'Budi' });
  });
  it('forUpdate (ubah) mengirim kolom kosong sebagai null agar benar-benar dihapus', () => {
    expect(forUpdate({ name: 'Budi', email: '', value: 0, phone: undefined })).toEqual({ name: 'Budi', email: null, value: 0 });
  });
});
