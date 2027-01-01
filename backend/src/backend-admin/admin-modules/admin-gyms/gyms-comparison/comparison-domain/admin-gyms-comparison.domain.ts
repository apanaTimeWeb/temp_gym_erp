// RESPONSIBILITY: Pure domain helpers for tenant-TZ benchmark date windows and BIGINT minor conversion (Rules 95, 109, 118).
// FLOW: QueryService & Mapper -> pure helpers (zero ORM deps).

import { GYMS_COMPARISON_DEFAULTS } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-constants/admin-gyms-comparison.constants';
import { GymsComparisonInvalidRangeException } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-exceptions/admin-gyms-comparison.exceptions';

import type {
  GymsComparisonRange,
  GymsComparisonWindow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-types/admin-gyms-comparison.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const dt = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === value;
}

function getTenantYearMonth(timezone: string, now: Date): { year: number; monthIdx: number } {
  let tz = timezone;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
  } catch {
    tz = GYMS_COMPARISON_DEFAULTS.TIMEZONE;
  }
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit' }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear());
  const monthIdx = Number(parts.find((p) => p.type === 'month')?.value ?? now.getUTCMonth() + 1) - 1;
  return { year, monthIdx };
}

function fmtDate(year: number, monthIdx: number, day: number): string {
  return new Date(Date.UTC(year, monthIdx, day)).toISOString().slice(0, 10);
}

/** Resolves tenant-TZ preset or custom comparison window (<=366 days). */
export function buildGymsComparisonWindow(
  range: GymsComparisonRange,
  startDate: string | undefined,
  endDate: string | undefined,
  timezone: string,
  now: Date = new Date(),
): GymsComparisonWindow {
  if (range === 'custom') {
    if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate) || startDate > endDate) {
      throw new GymsComparisonInvalidRangeException();
    }
    const span = Math.floor((Date.parse(`${endDate}T00:00:00.000Z`) - Date.parse(`${startDate}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
    if (span <= 0 || span > GYMS_COMPARISON_DEFAULTS.MAX_CUSTOM_RANGE_DAYS) throw new GymsComparisonInvalidRangeException();
    return { range, startDate, endDate, fromMonth: startDate.slice(0, 7), toMonth: endDate.slice(0, 7), timezone };
  }
  const { year, monthIdx } = getTenantYearMonth(timezone, now);
  let from = fmtDate(year, monthIdx, 1);
  let to = fmtDate(year, monthIdx + 1, 0);
  if (range === 'last_month') {
    from = fmtDate(year, monthIdx - 1, 1);
    to = fmtDate(year, monthIdx, 0);
  } else if (range === 'last_3_months') {
    from = fmtDate(year, monthIdx - 2, 1);
  } else if (range === 'this_year') {
    from = fmtDate(year, 0, 1);
    to = fmtDate(year, 11, 31);
  }
  return { range, startDate: from, endDate: to, fromMonth: from.slice(0, 7), toMonth: to.slice(0, 7), timezone };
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
