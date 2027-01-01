// RESPONSIBILITY: Pure mapper converting raw HR/finance SQL summary aggregates into Rule 109/118 BIGINT-safe wire DTO.
// FLOW: SummaryReadRepository -> mapSummaryRowToWire() -> QueryService.

import { STAFF_LEDGER_LIMITS } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-constants/admin-finance-staff-ledger-management.constants';
import { toExactBigInt } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-domain/admin-finance-staff-ledger-management.domain';

import type {
  FinanceStaffLedgerSummaryWire,
  RawStaffLedgerSummaryRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-types/admin-finance-staff-ledger-management.types';

/** Maps real TENANT_DB payroll/dues/ledger aggregates into FinanceStaffLedgerSummaryWire. */
export function mapSummaryRowToWire(
  row: RawStaffLedgerSummaryRow,
  periodMonth: string,
): FinanceStaffLedgerSummaryWire {
  const payrollTotal = toExactBigInt(row.payroll_total_minor);
  const payrollPaid = toExactBigInt(row.payroll_paid_minor);
  const payrollPending = toExactBigInt(row.payroll_pending_minor);
  const openDues = toExactBigInt(row.open_dues_minor);
  const totalDue = payrollPending + openDues;
  const advanceGiven = toExactBigInt(row.advance_given_minor);
  const pendingPayrollCount = Number(row.pending_payroll_count ?? 0);
  const openDuesCount = Number(row.open_dues_count ?? 0);

  return {
    totalSalaryThisMonth: Number(payrollTotal),
    totalSalaryPaid: Number(payrollPaid),
    totalSalaryDue: Number(totalDue),
    totalAdvanceGiven: Number(advanceGiven),
    pendingPaymentsCount: pendingPayrollCount + openDuesCount,
    totalStaff: Number(row.total_staff ?? 0),
    activeStaff: Number(row.active_staff ?? 0),
    totalPayrollThisMonth: Number(payrollTotal),
    paidCount: Number(row.paid_count ?? 0),
    pendingCount: pendingPayrollCount,
    totalSalaryThisMonthMinor: payrollTotal.toString(),
    totalSalaryPaidMinor: payrollPaid.toString(),
    totalSalaryDueMinor: totalDue.toString(),
    totalAdvanceGivenMinor: advanceGiven.toString(),
    currency: row.primary_currency || STAFF_LEDGER_LIMITS.DEFAULT_CURRENCY,
    hasMixedCurrencies: Number(row.distinct_currencies ?? 0) > 1,
    periodMonth,
  };
}
