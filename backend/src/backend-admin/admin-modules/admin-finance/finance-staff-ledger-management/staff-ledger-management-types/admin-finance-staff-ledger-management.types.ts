// RESPONSIBILITY: Internal raw PG row types and Rule 109/119 BIGINT-safe wire contracts for finance-staff-ledger-management.
// FLOW: ReadRepositories -> Raw*Row -> Domain/Mappers -> *Wire -> Services/Controllers.

import type { LedgerEntryDirection } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/ledger-entry.entity';

/** Public double-entry staff ledger row carrying exact string `*Minor` + numeric FE fields. */
export interface LedgerEntryWire {
  readonly id: string;
  readonly staffId: string;
  readonly journalId: string;
  readonly date: string;
  readonly type: string;
  readonly direction: LedgerEntryDirection;
  readonly currency: string;
  readonly credit: number;
  readonly debit: number;
  readonly balance: number;
  readonly openingBalance: number;
  readonly creditMinor: string;
  readonly debitMinor: string;
  readonly balanceMinor: string;
  readonly openingBalanceMinor: string;
  readonly notes?: string;
  readonly referenceNo?: string;
  readonly paymentMode?: string;
}

/** Public HR/finance summary KPIs sourced strictly from real TENANT_DB rows (Rules 109 & 118). */
export interface FinanceStaffLedgerSummaryWire {
  readonly totalSalaryThisMonth: number;
  readonly totalSalaryPaid: number;
  readonly totalSalaryDue: number;
  readonly totalAdvanceGiven: number;
  readonly pendingPaymentsCount: number;
  readonly totalStaff: number;
  readonly activeStaff: number;
  readonly totalPayrollThisMonth: number;
  readonly paidCount: number;
  readonly pendingCount: number;
  readonly totalSalaryThisMonthMinor: string;
  readonly totalSalaryPaidMinor: string;
  readonly totalSalaryDueMinor: string;
  readonly totalAdvanceGivenMinor: string;
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
  readonly periodMonth: string;
}

/** Raw PostgreSQL row from immutable TENANT_DB.ledger_entries. */
export interface RawStaffLedgerRow {
  readonly id: string;
  readonly staff_id: string;
  readonly journal_id: string;
  readonly created_at: Date | string;
  readonly entry_type: string;
  readonly direction: LedgerEntryDirection;
  readonly amount_minor: string | number;
  readonly currency: string;
  readonly reference_type: string;
  readonly reference_id: string;
  readonly payment_method: string | null;
  readonly narration: string | null;
}

/** Raw summary aggregate row built from staff, payrolls, staff_dues, and ledger_entries. */
export interface RawStaffLedgerSummaryRow {
  readonly total_staff: string | number;
  readonly active_staff: string | number;
  readonly payroll_total_minor: string | number;
  readonly payroll_paid_minor: string | number;
  readonly payroll_pending_minor: string | number;
  readonly paid_count: string | number;
  readonly pending_payroll_count: string | number;
  readonly open_dues_minor: string | number;
  readonly open_dues_count: string | number;
  readonly advance_given_minor: string | number;
  readonly distinct_currencies: string | number;
  readonly primary_currency: string | null;
}
