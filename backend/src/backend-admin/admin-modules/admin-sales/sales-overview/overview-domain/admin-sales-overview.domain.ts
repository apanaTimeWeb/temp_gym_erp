// RESPONSIBILITY: Pure tenant-timezone date-window resolver and Rule 109 currency/range validators (zero ORM deps).
// FLOW: QueryService -> resolveOverviewDateWindow() -> ReadRepo / ReferralRepo.

import {
  SALES_OVERVIEW_LIMITS,
  SALES_OVERVIEW_PATTERNS,
  SalesOverviewDateRange,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-constants/admin-sales-overview.constants';
import {
  SalesOverviewInvalidCurrencyException,
  SalesOverviewInvalidRangeException,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-exceptions/admin-sales-overview.exceptions';

import type { SalesDateWindow } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-types/admin-sales-overview.types';

const MS_PER_DAY = 86_400_000;

export function normalizeTimezone(raw: string | null | undefined): string {
  const tz = (raw ?? '').trim();
  if (!tz) return SALES_OVERVIEW_LIMITS.DEFAULT_TIMEZONE;
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return SALES_OVERVIEW_LIMITS.DEFAULT_TIMEZONE;
  }
}

export function assertOptionalIsoCurrency(raw: string | undefined): string | undefined {
  if (raw === undefined || raw.trim() === '') return undefined;
  const code = raw.trim().toUpperCase();
  if (!SALES_OVERVIEW_PATTERNS.ISO_CURRENCY.test(code)) throw new SalesOverviewInvalidCurrencyException();
  return code;
}

function formatYmd(year: number, monthIndex: number, day: number): string {
  const dt = new Date(Date.UTC(year, monthIndex, day));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function todayPartsInTz(now: Date, timezone: string): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  return {
    year: Number(parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear()),
    month: Number(parts.find((p) => p.type === 'month')?.value ?? now.getUTCMonth() + 1) - 1,
    day: Number(parts.find((p) => p.type === 'day')?.value ?? now.getUTCDate()),
  };
}

function parseStrictIsoDate(value: string | undefined): number | null {
  if (!value || !SALES_OVERVIEW_PATTERNS.ISO_DATE.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt.getTime();
}

/** Resolves tenant-timezone start/end date bounds and bucket granularity for all 8 range presets. */
export function resolveOverviewDateWindow(
  range: SalesOverviewDateRange,
  timezoneRaw: string,
  startDate?: string,
  endDate?: string,
  now: Date = new Date(),
): SalesDateWindow {
  const timezone = normalizeTimezone(timezoneRaw);
  const { year, month } = todayPartsInTz(now, timezone);

  switch (range) {
    case SalesOverviewDateRange.THIS_MONTH:
      return { range, timezone, granularity: 'DAY', startDate: formatYmd(year, month, 1), endDate: formatYmd(year, month + 1, 0) };
    case SalesOverviewDateRange.LAST_MONTH:
      return { range, timezone, granularity: 'DAY', startDate: formatYmd(year, month - 1, 1), endDate: formatYmd(year, month, 0) };
    case SalesOverviewDateRange.LAST_3_MONTHS:
      return { range, timezone, granularity: 'MONTH', startDate: formatYmd(year, month - 2, 1), endDate: formatYmd(year, month + 1, 0) };
    case SalesOverviewDateRange.LAST_6_MONTHS:
      return { range, timezone, granularity: 'MONTH', startDate: formatYmd(year, month - 5, 1), endDate: formatYmd(year, month + 1, 0) };
    case SalesOverviewDateRange.THIS_YEAR:
      return { range, timezone, granularity: 'MONTH', startDate: formatYmd(year, 0, 1), endDate: formatYmd(year, 12, 0) };
    case SalesOverviewDateRange.MONTHLY:
      return { range, timezone, granularity: 'MONTH', startDate: formatYmd(year, month - 11, 1), endDate: formatYmd(year, month + 1, 0) };
    case SalesOverviewDateRange.YEARLY:
      return { range, timezone, granularity: 'YEAR', startDate: formatYmd(year - 4, 0, 1), endDate: formatYmd(year, 12, 0) };
    case SalesOverviewDateRange.CUSTOM: {
      const startMs = parseStrictIsoDate(startDate);
      const endMs = parseStrictIsoDate(endDate);
      if (startMs === null || endMs === null || startMs > endMs) throw new SalesOverviewInvalidRangeException();
      const spanDays = Math.floor((endMs - startMs) / MS_PER_DAY) + 1;
      if (spanDays > SALES_OVERVIEW_LIMITS.MAX_CUSTOM_RANGE_DAYS) throw new SalesOverviewInvalidRangeException();
      return {
        range, timezone,
        startDate: startDate as string,
        endDate: endDate as string,
        granularity: spanDays <= SALES_OVERVIEW_LIMITS.DAILY_BUCKET_MAX_DAYS ? 'DAY' : 'MONTH',
      };
    }
  }
}
