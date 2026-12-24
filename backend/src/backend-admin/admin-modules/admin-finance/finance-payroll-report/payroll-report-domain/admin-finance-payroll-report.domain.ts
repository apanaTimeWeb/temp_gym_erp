// RESPONSIBILITY: Pure domain helpers for payroll date range validation and BIGINT minor-unit conversion (Rules 109, 118).
// FLOW: QueryService & Mapper -> pure helpers (zero ORM deps).

import { PAYROLL_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-constants/admin-finance-payroll-report.constants';
import { PayrollReportInvalidRangeException } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-exceptions/admin-finance-payroll-report.exceptions';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export function isValidPayrollDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const dt = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === value;
}

export function validatePayrollDateRange(from: string, to: string): { fromMonth: string; toMonth: string } {
  if (!isValidPayrollDate(from) || !isValidPayrollDate(to) || from > to) {
    throw new PayrollReportInvalidRangeException();
  }
  const spanDays = Math.floor((Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
  if (spanDays <= 0 || spanDays > PAYROLL_REPORT_DEFAULTS.MAX_RANGE_DAYS) {
    throw new PayrollReportInvalidRangeException();
  }
  return { fromMonth: from.slice(0, 7), toMonth: to.slice(0, 7) };
}

export function toMinorString(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '0';
  return BigInt(String(value).trim() || '0').toString();
}

export function toSafeMinorNumber(minorStr: string): number {
  const num = Number(minorStr);
  return Number.isSafeInteger(num) ? num : 0;
}
