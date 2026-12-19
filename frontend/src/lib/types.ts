// Tipe data yang sama bentuknya dengan respons API backend.

export type Role = 'ADMIN' | 'MANAGER' | 'SALES';
export type LeadStage = 'NEW' | 'CONTACTED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';
export type ActivityType = 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
export type TransactionStatus = 'PENDING' | 'PAID' | 'OVERDUE';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
  _count?: { leads: number; customers: number };
}

export interface UserRef {
  id: string;
  name: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Lead {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  source: string | null;
  value: number;
  stage: LeadStage;
  notes: string | null;
  ownerId: string;
  owner: UserRef;
  customerId: string | null;
  customer?: { id: string; name: string; company: string | null } | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  activities?: Activity[];
  _count?: { activities: number };
}

export interface Customer {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  ownerId: string;
  owner: UserRef;
  createdAt: string;
  totalPaid: number;
  _count?: { transactions: number };
  leads?: { id: string; name: string; stage: LeadStage; value: number }[];
  activities?: Activity[];
  transactions?: Transaction[];
}

export interface Activity {
  id: string;
  type: ActivityType;
  subject: string;
  description: string | null;
  date: string;
  user: UserRef;
  leadId: string | null;
  customerId: string | null;
  lead?: { id: string; name: string; company: string | null } | null;
  customer?: { id: string; name: string; company: string | null } | null;
}

export interface Transaction {
  id: string;
  invoiceNumber: string;
  description: string | null;
  amount: number;
  status: TransactionStatus;
  dueDate: string;
  paidAt: string | null;
  customerId: string;
  customer?: { id: string; name: string; company: string | null };
  createdAt: string;
}

export interface DashboardSummary {
  kpis: {
    revenue: { value: number; change: number | null };
    newLeads: { value: number; change: number | null };
    conversionRate: { value: number };
    pipelineValue: { value: number };
    newCustomers: { value: number };
  };
  monthlyRevenue: { month: string; revenue: number }[];
  pipeline: { stage: LeadStage; count: number; value: number }[];
  topSales: { id: string; name: string; revenue: number }[];
  recentActivities: Activity[];
  dueInvoices: Transaction[];
}

export interface SalesReport {
  range: { from: string; to: string };
  summary: {
    revenue: number;
    revenueChange: number | null;
    paidInvoices: number;
    averageInvoice: number;
    newLeads: number;
    won: number;
    lost: number;
    wonValue: number;
    conversionRate: number;
  };
  trend: { granularity: 'day' | 'month'; points: { period: string; revenue: number }[] };
  bySales: {
    id: string;
    name: string;
    revenue: number;
    won: number;
    lost: number;
    conversionRate: number;
    newLeads: number;
    activities: number;
  }[];
  bySource: { source: string; leads: number; won: number; value: number; conversionRate: number }[];
  topCustomers: { id: string; name: string; revenue: number; invoices: number }[];
}

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGIN_FAILED';
export type AuditEntity = 'LEAD' | 'CUSTOMER' | 'TRANSACTION' | 'ACTIVITY' | 'USER';

/** Satu perubahan field di audit log. */
export interface AuditChange {
  field: string;
  from: unknown;
  to: unknown;
}

export interface AuditLog {
  id: string;
  action: AuditAction;
  entityType: AuditEntity;
  entityId: string | null;
  entityLabel: string;
  changes: AuditChange[] | null;
  actorId: string | null;
  actorName: string;
  actor: { id: string; name: string; role: Role } | null;
  ip: string | null;
  createdAt: string;
}
