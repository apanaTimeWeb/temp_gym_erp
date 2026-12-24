// RESPONSIBILITY: Pure domain helpers for P&L date range validation, clamped profit margin, and BIGINT minor math (Rules 109, 118).
// FLOW: QueryService & Mapper -> pure helpers (zero ORM deps).

import { PNL_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-constants/admin-finance-profit-and-loss-report.constants';
import { PnLReportInvalidRangeException } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-exceptions/admin-finance-profit-and-loss-report.exceptions';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export function isValidPnLDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const dt = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === value;
}

export function validatePnLDateRange(from: string, to: string): { fromMonth: string; toMonth: string } {
  if (!isValidPnLDate(from) || !isValidPnLDate(to) || from > to) {
    throw new PnLReportInvalidRangeException();
  }
  const spanDays = Math.floor((Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
  if (spanDays <= 0 || spanDays > PNL_REPORT_DEFAULTS.MAX_RANGE_DAYS) {
    throw new PnLReportInvalidRangeException();
  }
  return { fromMonth: from.slice(0, 7), toMonth: to.slice(0, 7) };
}

export function toMinorBigInt(value: string | number | null | undefined): bigint {
  if (value === null || value === undefined) return 0n;
  const raw = String(value).trim();
  return raw ? BigInt(raw) : 0n;
}

export function toSafeMinorNumber(value: bigint): number {
  const num = Number(value);
  return Number.isSafeInteger(num) ? num : 0;
}

export function computeProfitMargin(revenue: bigint, expenses: bigint): number {
  if (revenue <= 0n) return expenses > 0n ? -100 : 0;
  const pct = Math.round((Number(revenue - expenses) / Number(revenue)) * 1000) / 10;
  return Math.max(-100, Math.min(100, pct));
}
