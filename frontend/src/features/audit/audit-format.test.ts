import { describe, expect, it } from 'vitest';
import { describeAction, entityHref, formatValue, visibleChanges } from './audit-format';

describe('audit-format', () => {
  it('menerjemahkan perubahan tahap menjadi label Indonesia', () => {
    expect(formatValue('stage', 'NEGOTIATION')).toBe('Negosiasi');
    expect(formatValue('stage', 'WON')).toBe('Deal');
  });

  it('memformat uang, status, dan nilai kosong', () => {
    expect(formatValue('amount', 1500000)).toMatch(/Rp\s?1\.500\.000/);
    expect(formatValue('status', 'PAID')).toBe('Lunas');
    expect(formatValue('company', null)).toBe('—');
  });

  it('membuat kalimat khusus untuk aksi yang umum', () => {
    expect(describeAction({ action: 'UPDATE', entityType: 'LEAD', changes: [{ field: 'stage', from: 'NEW', to: 'CONTACTED' }] })).toBe(
      'memindahkan tahap lead',
    );
    expect(
      describeAction({ action: 'UPDATE', entityType: 'TRANSACTION', changes: [{ field: 'status', from: 'PENDING', to: 'PAID' }] }),
    ).toBe('menandai transaksi lunas');
    expect(describeAction({ action: 'CREATE', entityType: 'CUSTOMER', changes: [{ field: 'fromLead', from: null, to: 'Andi' }] })).toBe(
      'menjadikan lead sebagai pelanggan',
    );
    expect(describeAction({ action: 'DELETE', entityType: 'CUSTOMER', changes: null })).toBe('menghapus pelanggan');
  });

  it('tidak menampilkan detail perubahan untuk login', () => {
    expect(visibleChanges({ action: 'LOGIN', changes: [{ field: 'x', from: 1, to: 2 }] })).toEqual([]);
  });

  it('tidak memberi link untuk data yang sudah dihapus', () => {
    expect(entityHref({ action: 'DELETE', entityType: 'LEAD', entityId: 'a' })).toBeNull();
    expect(entityHref({ action: 'UPDATE', entityType: 'LEAD', entityId: 'a' })).toBe('/leads/a');
  });
});
