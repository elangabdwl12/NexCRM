import { ForbiddenException } from '@nestjs/common';
import { assertOwner, canSeeAll, ownerFilter } from './access.js';
import { AuthUser } from '../decorators/current-user.decorator.js';

const admin: AuthUser = { id: 'a1', email: 'a@x.id', name: 'Admin', role: 'ADMIN' };
const manager: AuthUser = { id: 'm1', email: 'm@x.id', name: 'Manajer', role: 'MANAGER' };
const sales: AuthUser = { id: 's1', email: 's@x.id', name: 'Sales', role: 'SALES' };

describe('aturan hak akses', () => {
  it('admin dan manajer melihat semua data', () => {
    expect(canSeeAll(admin)).toBe(true);
    expect(canSeeAll(manager)).toBe(true);
    expect(ownerFilter(manager)).toEqual({});
  });

  it('sales hanya melihat data miliknya', () => {
    expect(canSeeAll(sales)).toBe(false);
    expect(ownerFilter(sales)).toEqual({ ownerId: 's1' });
  });

  it('sales ditolak saat membuka data sales lain', () => {
    expect(() => assertOwner(sales, 's1')).not.toThrow();
    expect(() => assertOwner(sales, 's2')).toThrow(ForbiddenException);
    expect(() => assertOwner(manager, 's2')).not.toThrow();
  });
});
