import type { ActivityType, LeadStage, Role, TransactionStatus } from './types';

/** Label dan warna tiap tahap pipeline (sesuai design system). */
export const STAGES: { value: LeadStage; label: string; className: string; color: string }[] = [
  { value: 'NEW', label: 'Baru', className: 'bg-[#E6EEFF] text-[#1D4ED8] dark:bg-[#1c2a4a] dark:text-[#93b4ff]', color: '#3B82F6' },
  { value: 'CONTACTED', label: 'Dihubungi', className: 'bg-[#EEF0FF] text-[#4338CA] dark:bg-[#23264a] dark:text-[#a5acff]', color: '#6366F1' },
  { value: 'PROPOSAL', label: 'Penawaran', className: 'bg-[#FFF0DC] text-[#9A4A00] dark:bg-[#3a2a14] dark:text-[#fbbf77]', color: '#F59E0B' },
  { value: 'NEGOTIATION', label: 'Negosiasi', className: 'bg-[#F1E9FF] text-[#6D28D9] dark:bg-[#2e2148] dark:text-[#c4a5ff]', color: '#8B5CF6' },
  { value: 'WON', label: 'Deal', className: 'bg-[#E3F6EC] text-[#0F6B3F] dark:bg-[#15321f] dark:text-[#6ee7a7]', color: '#10B981' },
  { value: 'LOST', label: 'Gagal', className: 'bg-[#FDE8E8] text-[#A11D1D] dark:bg-[#3a1d1d] dark:text-[#ff9b9b]', color: '#EF4444' },
];
export const stageInfo = (stage: LeadStage) => STAGES.find((s) => s.value === stage)!;

export const TRANSACTION_STATUS: Record<TransactionStatus, { label: string; className: string }> = {
  PENDING: { label: 'Menunggu', className: 'bg-[#FFF0DC] text-[#9A4A00] dark:bg-[#3a2a14] dark:text-[#fbbf77]' },
  PAID: { label: 'Lunas', className: 'bg-[#E3F6EC] text-[#0F6B3F] dark:bg-[#15321f] dark:text-[#6ee7a7]' },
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
