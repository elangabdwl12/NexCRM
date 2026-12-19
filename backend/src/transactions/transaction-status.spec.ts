import { describe, expect, it } from 'vitest';
import { TransactionStatus } from '../generated/prisma/client.js';
import { resolveStatus } from './transaction-status.js';

const now = new Date('2026-12-19T10:00:00Z');
const past = new Date('2026-12-01T00:00:00Z');
const future = new Date('2027-01-10T00:00:00Z');

describe('resolveStatus', () => {
  it('PENDING yang lewat jatuh tempo menjadi OVERDUE', () => {
    expect(resolveStatus(TransactionStatus.PENDING, past, now)).toBe(TransactionStatus.OVERDUE);
  });
  it('OVERDUE yang jatuh temponya dimundurkan kembali PENDING', () => {
    expect(resolveStatus(TransactionStatus.OVERDUE, future, now)).toBe(TransactionStatus.PENDING);
  });
  it('PAID tidak pernah berubah', () => {
    expect(resolveStatus(TransactionStatus.PAID, past, now)).toBe(TransactionStatus.PAID);
  });
});
