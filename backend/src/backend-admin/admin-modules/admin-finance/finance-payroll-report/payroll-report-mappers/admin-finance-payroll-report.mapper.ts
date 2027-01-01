// RESPONSIBILITY: Maps real TENANT_DB payroll summary rows into canonical PayrollSummaryRowView[] (Rule 109 minor units).
// FLOW: QueryService -> mapPayrollSummaryRow() -> JSON or RAG mapper.

import {
  toMinorString,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-domain/admin-finance-payroll-report.domain';

import type {
  PayrollReportRawRow,
  PayrollSummaryRowView,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-types/admin-finance-payroll-report.types';

export function mapPayrollSummaryRow(row: PayrollReportRawRow): PayrollSummaryRowView {
  const totalPayrollMinor = toMinorString(row.totalPayrollMinor);
  const paidMinor = toMinorString(row.paidMinor);
  const pendingMinor = toMinorString(row.pendingMinor);
  const advancesMinor = toMinorString(row.advancesMinor);

  return {
    gymId: row.gymId,
    gymName: row.gymName,
    currency: row.currency,
    totalStaff: Number(row.totalStaff ?? 0),
    totalPayroll: toSafeMinorNumber(totalPayrollMinor),
    totalPayrollMinor,
    paid: toSafeMinorNumber(paidMinor),
    paidMinor,
    pending: toSafeMinorNumber(pendingMinor),
    pendingMinor,
    advances: toSafeMinorNumber(advancesMinor),
    advancesMinor,
  };
}
