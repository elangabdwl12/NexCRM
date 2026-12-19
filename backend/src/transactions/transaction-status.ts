import { TransactionStatus } from '../generated/prisma/client.js';

/**
 * Status tagihan yang benar berdasarkan tanggal jatuh tempo:
 * - PENDING yang sudah lewat jatuh tempo → OVERDUE
 * - OVERDUE yang jatuh temponya dimundurkan ke masa depan → kembali PENDING
 * - PAID tidak pernah diubah otomatis.
 */
export function resolveStatus(status: TransactionStatus, dueDate: Date, now = new Date()): TransactionStatus {
  if (status === TransactionStatus.PAID) return status;
  return dueDate < now ? TransactionStatus.OVERDUE : TransactionStatus.PENDING;
}
