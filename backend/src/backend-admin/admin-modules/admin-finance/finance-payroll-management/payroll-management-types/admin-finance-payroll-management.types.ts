// RESPONSIBILITY: Internal raw PG row types, event/audit input, and Rule 109 wire contracts for finance-payroll-management.
// FLOW: Read/Write Repos -> Mapper/Orchestrator -> Controllers.

import type {
  PayrollPaymentMode,
  PayrollStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/payroll.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface PayrollWire {
  readonly id: string;
  readonly staffId: string;
  readonly branchId: string;
  readonly month: string;
  readonly amount: number;
  readonly totalMinor: number;
  readonly paidAmount: number;
  readonly paidMinor: number;
  readonly pendingAmount: number;
  readonly pendingMinor: number;
  readonly currency: string;
  readonly status: PayrollStatus;
  readonly paidAt: string | null;
  readonly paymentMode: PayrollPaymentMode | null;
  readonly notes: string | null;
  readonly referenceCode: string | null;
  readonly staff?: {
    readonly name: string;
    readonly role: string;
  };
}

export interface PayrollsListData {
  readonly payrolls: PayrollWire[];
  readonly total: number;
}

export interface PayrollsListResult {
  readonly data: PayrollsListData;
  readonly meta: PaginationMeta;
  readonly message: string;
}

export interface RawPayrollRow {
  readonly id: string;
  readonly staff_id: string;
  readonly branch_id: string;
  readonly period_month: string;
  readonly total_minor: number;
  readonly paid_minor: number;
  readonly pending_minor: number;
  readonly currency: string;
  readonly status: PayrollStatus;
  readonly paid_at: Date | string | null;
  readonly payment_mode: PayrollPaymentMode | null;
  readonly notes: string | null;
  readonly reference_code: string | null;
  readonly staff_name: string | null;
  readonly staff_role: string | null;
}

export interface StaffOwnerRow {
  readonly id: string;
  readonly primary_branch_id: string;
  readonly full_name: string;
  readonly role_code: string;
}

export interface PayrollAuditEventInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly eventName: string;
  readonly eventPayload: Record<string, unknown>;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
}
