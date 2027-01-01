// RESPONSIBILITY: Pure domain helpers for safe percentages, tenant-TZ windows, and branch status labels (zero ORM imports, Rules 71, 89).
// FLOW: Repositories/Services -> pure math & date helpers.

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import type { ReportsRangePreset } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-constants/manager-reports-overview.constants';

/** Converts SQL numeric/bigint strings safely to integer minor units or counts. */
export function toSafeInt(val: number | string | null | undefined): number {
  const n = Number(val ?? 0);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

/** Converts SQL numeric/bigint strings safely to non-negative integer. */
export function toNonNegInt(val: number | string | null | undefined): number {
  return Math.max(0, toSafeInt(val));
}

/** Computes bounded percentage rounded to 1 decimal (0 when denominator <= 0). */
export function computePercent(part: number, total: number): number {
  if (total <= 0 || part <= 0) return 0;
  return Math.min(100, Math.round((part / total) * 1000) / 10);
}

/** Shifts YYYY-MM-DD's year-month by delta months and returns YYYY-MM. */
export function shiftMonthPrefix(dateStr: string, deltaMonths: number): string {
  const dt = new Date(Date.UTC(Number(dateStr.slice(0, 4)), Number(dateStr.slice(5, 7)) - 1 + deltaMonths, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Validates that a YYYY-MM-DD string represents a real civil calendar date (rejects e.g. 2026-02-31). */
export function isValidReportCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y = 0, m = 0, d = 0] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    !Number.isNaN(dt.getTime()) &&
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/** Resolves inclusive civil-date range bounds anchored to tenant IANA timezone (Rule 71). */
export function resolveReportRange(
  range: ReportsRangePreset,
  timezone: string,
  startDate?: string,
  endDate?: string,
  now: Date = new Date(),
): { from: string; to: string; todayDate: string; invalid?: boolean } {
  const todayDate = formatDateInTimezone(now, timezone);
  if (range === 'custom') {
    if (
      !startDate ||
      !endDate ||
      !isValidReportCivilDate(startDate) ||
      !isValidReportCivilDate(endDate) ||
      startDate > endDate
    ) {
      return { from: todayDate, to: todayDate, todayDate, invalid: true };
    }
    return { from: startDate, to: endDate, todayDate };
  }
  const ym = todayDate.slice(0, 7);
  const lastDay = (p: string): string =>
    `${p}-${String(new Date(Date.UTC(Number(p.slice(0, 4)), Number(p.slice(5, 7)), 0)).getUTCDate()).padStart(2, '0')}`;

  if (range === 'this_month' || range === 'monthly') return { from: `${ym}-01`, to: lastDay(ym), todayDate };
  if (range === 'last_month') {
    const prev = shiftMonthPrefix(todayDate, -1);
    return { from: `${prev}-01`, to: lastDay(prev), todayDate };
  }
  if (range === 'last_3_months') return { from: `${shiftMonthPrefix(todayDate, -2)}-01`, to: lastDay(ym), todayDate };
  if (range === 'last_6_months') return { from: `${shiftMonthPrefix(todayDate, -5)}-01`, to: lastDay(ym), todayDate };
  return { from: `${todayDate.slice(0, 4)}-01-01`, to: `${todayDate.slice(0, 4)}-12-31`, todayDate };
}

/** Classifies single-branch operational status strictly from real attendance rate. */
export function classifyBranchStatus(attendanceRate: number): 'EXCELLING' | 'ON_TRACK' | 'ATTENTION' {
  if (attendanceRate >= 75) return 'EXCELLING';
  if (attendanceRate >= 45) return 'ON_TRACK';
  return 'ATTENTION';
}
