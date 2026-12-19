import type { ActivityType, LeadStage, Role, TransactionStatus } from './types';

/**
 * Label dan warna tiap tahap pipeline.
 * Warnanya bergradasi dari abu-abu (baru) ke lime (deal), mengikuti palet NexCRM.
 */
export const STAGES: { value: LeadStage; label: string; className: string; color: string }[] = [
  { value: 'NEW', label: 'Baru', className: 'bg-[#eef0f3] text-[#374151] dark:bg-[#2a3443] dark:text-[#d1d5db]', color: '#9ca3af' },
  { value: 'CONTACTED', label: 'Dihubungi', className: 'bg-[#e2e8f0] text-[#1f2937] dark:bg-[#334155] dark:text-[#e2e8f0]', color: '#64748b' },
  { value: 'PROPOSAL', label: 'Penawaran', className: 'bg-[#f7fee7] text-[#3f6212] dark:bg-[#243114] dark:text-[#d9f99d]', color: '#bef264' },
  { value: 'NEGOTIATION', label: 'Negosiasi', className: 'bg-[#ecfccb] text-[#365314] dark:bg-[#2c3b14] dark:text-[#bef264]', color: '#84cc16' },
  { value: 'WON', label: 'Deal', className: 'bg-[#a3e635] text-[#1f2937]', color: '#a3e635' },
  { value: 'LOST', label: 'Gagal', className: 'bg-[#fde8e8] text-[#a11d1d] dark:bg-[#3a1d1d] dark:text-[#ff9b9b]', color: '#f87171' },
];
export const stageInfo = (stage: LeadStage) => STAGES.find((s) => s.value === stage)!;

export const TRANSACTION_STATUS: Record<TransactionStatus, { label: string; className: string }> = {
  PENDING: { label: 'Menunggu', className: 'bg-[#fef3c7] text-[#92400e] dark:bg-[#3a2a14] dark:text-[#fcd34d]' },
  PAID: { label: 'Lunas', className: 'bg-[#ecfccb] text-[#3f6212] dark:bg-[#2c3b14] dark:text-[#bef264]' },
  OVERDUE: { label: 'Jatuh tempo', className: 'bg-[#FDE8E8] text-[#A11D1D] dark:bg-[#3a1d1d] dark:text-[#ff9b9b]' },
};

export const ACTIVITY_TYPES: Record<ActivityType, string> = {
  CALL: 'Telepon',
  EMAIL: 'Email',
  MEETING: 'Meeting',
  NOTE: 'Catatan',
};

export const ROLES: Record<Role, string> = {
  ADMIN: 'Admin',
  MANAGER: 'Manajer',
  SALES: 'Sales',
};

export const LEAD_SOURCES = ['Website', 'Referral', 'Pameran', 'Instagram', 'Cold call', 'LinkedIn', 'Lainnya'];
