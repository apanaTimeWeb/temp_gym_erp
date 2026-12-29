// RESPONSIBILITY: Pure domain helpers for tenant-TZ date windows, custom bounds, branch normalization, and LIKE escaping.
// FLOW: QueryService -> pure helpers (zero ORM deps).

import { SALES_MEM_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-constants/admin-sales-membership-report.constants';
import { SalesMemReportInvalidRangeException } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-exceptions/admin-sales-membership-report.exceptions';

import type {
  SalesMemReportRange,
  SalesMemReportWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-types/admin-sales-membership-report.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const dt = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === value;
}

function resolveSafeTimezone(timezone: string): string {
  try {
    Intl.DateTimeFormat('en-CA', { timeZone: timezone });
    return timezone;
  } catch {
    return SALES_MEM_REPORT_DEFAULTS.TIMEZONE;
  }
}

function getTodayInTimezone(timezone: string, now: Date): { year: number; month: number; day: number } {
  const safeTz = resolveSafeTimezone(timezone);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const pick = (type: string): number => Number(parts.find((p) => p.type === type)?.value ?? '1');
  return { year: pick('year'), month: pick('month'), day: pick('day') };
}

function fmtDate(year: number, month1: number, day: number): string {
  const dt = new Date(Date.UTC(year, month1 - 1, day));
  return dt.toISOString().slice(0, 10);
}

function lastDayOfMonth(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

export function buildSalesMemReportWindow(
  input: { range?: SalesMemReportRange; startDate?: string; endDate?: string },
  timezone: string,
  now: Date = new Date(),
): SalesMemReportWindow {
  const range: SalesMemReportRange = input.range ?? SALES_MEM_REPORT_DEFAULTS.DEFAULT_RANGE;
  const safeTimezone = resolveSafeTimezone(timezone);
  if (range === 'custom') {
    if (!isValidIsoDate(input.startDate) || !isValidIsoDate(input.endDate) || input.startDate > input.endDate) {
      throw new SalesMemReportInvalidRangeException();
    }
    const span = Math.floor((Date.parse(`${input.endDate}T00:00:00.000Z`) - Date.parse(`${input.startDate}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
    if (span <= 0 || span > SALES_MEM_REPORT_DEFAULTS.MAX_RANGE_DAYS) {
      throw new SalesMemReportInvalidRangeException();
    }
    return { range, startDate: input.startDate, endDate: input.endDate, timezone: safeTimezone };
  }

  const today = getTodayInTimezone(safeTimezone, now);
  if (range === 'last_month') {
    const dt = new Date(Date.UTC(today.year, today.month - 2, 1));
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    return { range, startDate: fmtDate(y, m, 1), endDate: fmtDate(y, m, lastDayOfMonth(y, m)), timezone: safeTimezone };
  }
  if (range === 'last_3_months') {
    const start = new Date(Date.UTC(today.year, today.month - 3, 1));
    return {
      range,
      startDate: fmtDate(start.getUTCFullYear(), start.getUTCMonth() + 1, 1),
      endDate: fmtDate(today.year, today.month, lastDayOfMonth(today.year, today.month)),
      timezone: safeTimezone,
    };
  }
  if (range === 'last_6_months') {
    const start = new Date(Date.UTC(today.year, today.month - 6, 1));
    return {
      range,
      startDate: fmtDate(start.getUTCFullYear(), start.getUTCMonth() + 1, 1),
      endDate: fmtDate(today.year, today.month, lastDayOfMonth(today.year, today.month)),
      timezone: safeTimezone,
    };
  }
  if (range === 'this_year' || range === 'yearly') {
    return { range, startDate: fmtDate(today.year, 1, 1), endDate: fmtDate(today.year, 12, 31), timezone: safeTimezone };
  }
  return {
    range,
    startDate: fmtDate(today.year, today.month, 1),
    endDate: fmtDate(today.year, today.month, lastDayOfMonth(today.year, today.month)),
    timezone: safeTimezone,
  };
}

export function normalizeBranchFilter(branchId: string | undefined): string | undefined {
  if (!branchId) return undefined;
  const trimmed = branchId.trim();
  if (!trimmed || trimmed === SALES_MEM_REPORT_DEFAULTS.ALL_BRANCHES_TOKEN) return undefined;
  return trimmed;
}

export function escapeIlikePattern(search: string | undefined): string | undefined {
  const trimmed = search?.trim();
  if (!trimmed) return undefined;
  return `%${trimmed.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}
