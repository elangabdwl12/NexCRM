import { ACTIVITY_TYPES, ROLES, TRANSACTION_STATUS, stageInfo } from '@/lib/constants';
import { formatDate, formatRupiah } from '@/lib/format';
import type { ActivityType, AuditAction, AuditChange, AuditEntity, AuditLog, LeadStage, Role, TransactionStatus } from '@/lib/types';

/**
 * Menerjemahkan isi audit log (kode dari backend) menjadi kalimat Bahasa Indonesia.
 * Dipisah dari komponen agar mudah diuji (lihat audit-format.test.ts).
 */

export const ENTITY_LABELS: Record<AuditEntity, string> = {
  LEAD: 'Lead',
  CUSTOMER: 'Pelanggan',
  TRANSACTION: 'Transaksi',
  ACTIVITY: 'Aktivitas',
  USER: 'Pengguna',
};

export const ACTION_LABELS: Record<AuditAction, string> = {
  CREATE: 'Membuat',
  UPDATE: 'Mengubah',
  DELETE: 'Menghapus',
  LOGIN: 'Login',
  LOGIN_FAILED: 'Login gagal',
};

const FIELD_LABELS: Record<string, string> = {
  name: 'Nama',
  company: 'Perusahaan',
  email: 'Email',
  phone: 'Telepon',
  address: 'Alamat',
  source: 'Sumber',
  value: 'Nilai',
  notes: 'Catatan',
  owner: 'Pemilik',
  stage: 'Tahap',
  description: 'Deskripsi',
  amount: 'Jumlah',
  status: 'Status',
  dueDate: 'Jatuh tempo',
  paidAt: 'Tanggal bayar',
  customer: 'Pelanggan',
  type: 'Jenis',
  role: 'Role',
  isActive: 'Status akun',
  password: 'Password',
  fromLead: 'Dari lead',
};

export const fieldLabel = (field: string) => FIELD_LABELS[field] ?? field;

/** Format satu nilai sesuai jenis field-nya (tahap → "Deal", uang → "Rp ...", dst.). */
export function formatValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  switch (field) {
    case 'stage':
      return stageInfo(value as LeadStage)?.label ?? String(value);
    case 'status':
      return TRANSACTION_STATUS[value as TransactionStatus]?.label ?? String(value);
    case 'value':
    case 'amount':
      return formatRupiah(Number(value));
    case 'dueDate':
    case 'paidAt':
      return formatDate(String(value));
    case 'type':
      return ACTIVITY_TYPES[value as ActivityType] ?? String(value);
    case 'role':
      return ROLES[value as Role] ?? String(value);
    case 'isActive':
      return value ? 'Aktif' : 'Nonaktif';
    case 'password':
      return value === 'RESET' ? 'direset admin' : 'diganti';
    default:
      return String(value);
  }
}

/** Kalimat utama, contoh: "mengubah tahap lead" / "menandai transaksi lunas" / "login". */
export function describeAction(log: Pick<AuditLog, 'action' | 'entityType' | 'changes'>): string {
  const entity = ENTITY_LABELS[log.entityType].toLowerCase();
  const changes = log.changes ?? [];
  if (log.action === 'LOGIN') return 'masuk ke aplikasi';
  if (log.action === 'LOGIN_FAILED') return 'gagal login (password salah atau akun tidak ditemukan)';
  if (log.action === 'CREATE') return changes.some((c) => c.field === 'fromLead') ? 'menjadikan lead sebagai pelanggan' : `membuat ${entity}`;
  if (log.action === 'DELETE') return `menghapus ${entity}`;
  // UPDATE: beri kalimat khusus untuk perubahan yang paling sering.
  if (changes.length === 1) {
    const [c] = changes;
    if (c.field === 'stage') return 'memindahkan tahap lead';
    if (c.field === 'status' && c.to === 'PAID') return 'menandai transaksi lunas';
    if (c.field === 'password') return c.to === 'RESET' ? 'mereset password' : 'mengganti password';
    if (c.field === 'isActive') return c.to ? 'mengaktifkan akun' : 'menonaktifkan akun';
  }
  return `mengubah ${entity}`;
}

/** Perubahan yang ditampilkan sebagai "Tahap: Negosiasi → Deal". Field yang hanya pelengkap disembunyikan. */
export function visibleChanges(log: Pick<AuditLog, 'action' | 'changes'>): AuditChange[] {
  if (log.action === 'LOGIN' || log.action === 'LOGIN_FAILED') return [];
  return (log.changes ?? []).filter((c) => c.field !== 'fromLead');
}

/** Link ke halaman data terkait (jika datanya masih ada dan punya halaman detail). */
export function entityHref(log: Pick<AuditLog, 'action' | 'entityType' | 'entityId'>): string | null {
  if (!log.entityId || log.action === 'DELETE') return null;
  if (log.entityType === 'LEAD') return `/leads/${log.entityId}`;
  if (log.entityType === 'CUSTOMER') return `/customers/${log.entityId}`;
  return null;
}
