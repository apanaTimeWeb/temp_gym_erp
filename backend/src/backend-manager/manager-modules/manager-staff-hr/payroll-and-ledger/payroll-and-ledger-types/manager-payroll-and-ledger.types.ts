// RESPONSIBILITY: Internal SQL row, domain, and FE-matching wire types for payroll-and-ledger.
// FLOW: Repositories -> Services -> Mappers -> ApiSuccess<T>.

import type {
  PayrollPaymentModeCode,
  PayrollStatusCode,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface PayrollDeductionsWire {
  tds: number;
  pf: number;
  esi: number;
  other: number;
}

/** FE payrollSchema-compatible wire DTO (integer minor units; honest zero deductions where DB has no columns). */
export interface PayrollWire {
  id: string;
  staffId: string;
  month: string;
  amount: number;
  netPayable: number;
  paidAmount: number;
  pendingAmount: number;
  currency: string;
  status: string;
  paidAt?: string;
  notes?: string;
  deductions: PayrollDeductionsWire;
  staff?: { name: string; role: string };
}

/** FE hrSummarySchema-compatible wire DTO (integer minor units). */
export interface HrSummaryWire {
  totalSalaryThisMonth: number;
  totalSalaryPaid: number;
  totalSalaryDue: number;
  totalAdvanceGiven: number;
  pendingPaymentsCount: number;
  totalStaff: number;
  activeStaff: number;
  totalPayrollThisMonth: number;
  paidCount: number;
}

/** FE ledgerEntrySchema-compatible wire DTO with running balance in minor units. */
export interface LedgerEntryWire {
  id: string;
  staffId: string;
  date: string;
  type: 'Salary Generated' | 'Salary Paid' | 'Advance Given' | 'Due Paid';
  credit: number;
  debit: number;
  balance: number;
  notes?: string;
  referenceNo?: string;
  paymentMode?: string;
}

export interface PayrollRawRow {
  id: string;
  staff_id: string;
  period_month: string;
  total_minor: number | string;
  paid_minor: number | string;
  pending_minor: number | string;
  currency: string;
  status: PayrollStatusCode;
  paid_at: Date | string | null;
  payment_mode: PayrollPaymentModeCode | null;
  notes: string | null;
  staff_name?: string | null;
  staff_role?: string | null;
}

export interface StaffBasicRow {
  id: string;
  user_id?: string | null;
  full_name: string;
  role_code: string;
  salary_minor: number | string;
  currency: string;
  status: string;
}

export interface LedgerRawRow {
  id: string;
  staff_id: string;
  created_at: Date | string;
  entry_type: string;
  direction: 'DEBIT' | 'CREDIT';
  amount_minor: number | string;
  reference_id: string;
  payment_method: string | null;
  narration: string | null;
}

export interface PaginatedWireResult<T> {
  data: T;
  meta: PaginationMeta;
  message: string;
}

export interface PayrollAuditEventInput {
  eventName: string;
  gymId: string;
  branchId: string;
  aggregateId: string;
  actorId: string;
  actorRole: string;
  correlationId: string;
  entityType: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  eventPayload: Record<string, unknown>;
}
