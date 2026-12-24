// RESPONSIBILITY: Pure domain helpers for tenant-TZ preset date windows and BIGINT minor conversion (Rules 95, 109, 118).
// FLOW: QueryService & Mapper -> pure helpers (zero ORM deps).

import { FIN_SUMMARY_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-constants/admin-finance-summary.constants';
import { FinanceSummaryInvalidRangeException } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-exceptions/admin-finance-summary.exceptions';

import type {
  FinanceSummaryDateWindow,
  FinanceSummaryRange,
} from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-types/admin-finance-summary.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const dt = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === value;
}

function getTenantTodayParts(timezone: string, now: Date): { year: number; month: number } {
  let tz = timezone;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
  } catch {
    tz = FIN_SUMMARY_DEFAULTS.TIMEZONE;
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear());
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? now.getUTCMonth() + 1);
  return { year, month };
}

function formatUtcDate(year: number, monthIndex: number, day: number): string {
  const dt = new Date(Date.UTC(year, monthIndex, day));
  return dt.toISOString().slice(0, 10);
}

/** Resolves tenant-timezone preset or custom range into safe SQL date bounds (Rule 118). */
export function buildFinanceSummaryWindow(
  range: FinanceSummaryRange,
  startDate: string | undefined,
  endDate: string | undefined,
  timezone: string,
  now: Date = new Date(),
): FinanceSummaryDateWindow {
  if (range === 'monthly' || range === 'yearly') {
    return {
      range,
      periodStart: null,
      periodEnd: null,
      periodFromMonth: null,
      periodToMonth: null,
      isAllTime: true,
      bucket: range === 'yearly' ? 'year' : 'month',
      timezone,
    };
  }

  if (range === 'custom') {
    if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate) || startDate > endDate) {
      throw new FinanceSummaryInvalidRangeException();
    }
    const spanDays =
      Math.floor((Date.parse(`${endDate}T00:00:00.000Z`) - Date.parse(`${startDate}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
    if (spanDays <= 0 || spanDays > FIN_SUMMARY_DEFAULTS.MAX_CUSTOM_RANGE_DAYS) {
      throw new FinanceSummaryInvalidRangeException();
    }
    return {
      range,
      periodStart: startDate,
      periodEnd: endDate,
      periodFromMonth: startDate.slice(0, 7),
      periodToMonth: endDate.slice(0, 7),
      isAllTime: false,
      bucket: 'month',
      timezone,
    };
  }

  const { year, month } = getTenantTodayParts(timezone, now);
  const monthIdx = month - 1;
  let periodStart: string;
  let periodEnd: string;

  switch (range) {
    case 'last_month':
      periodStart = formatUtcDate(year, monthIdx - 1, 1);
      periodEnd = formatUtcDate(year, monthIdx, 0);
      break;
    case 'last_3_months':
      periodStart = formatUtcDate(year, monthIdx - 2, 1);
      periodEnd = formatUtcDate(year, monthIdx + 1, 0);
      break;
    case 'last_6_months':
      periodStart = formatUtcDate(year, monthIdx - 5, 1);
      periodEnd = formatUtcDate(year, monthIdx + 1, 0);
      break;
    case 'this_year':
      periodStart = formatUtcDate(year, 0, 1);
      periodEnd = formatUtcDate(year, 11, 31);
      break;
    case 'this_month':
    default:
      periodStart = formatUtcDate(year, monthIdx, 1);
      periodEnd = formatUtcDate(year, monthIdx + 1, 0);
      break;
  }

  return {
    range,
    periodStart,
    periodEnd,
    periodFromMonth: periodStart.slice(0, 7),
    periodToMonth: periodEnd.slice(0, 7),
    isAllTime: false,
    bucket: 'month',
    timezone,
  };
}

export function normalizeBranchFilter(branchId: string | undefined): string | undefined {
  if (!branchId) return undefined;
  const trimmed = branchId.trim();
  if (!trimmed || trimmed === FIN_SUMMARY_DEFAULTS.ALL_BRANCHES_TOKEN) return undefined;
  return trimmed;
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
