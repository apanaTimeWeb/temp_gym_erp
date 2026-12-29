// RESPONSIBILITY: Pure date-window math, rate calculations, and safe numeric coercion with ZERO ORM imports (Rules 34, 71).
// FLOW: DTOs/Services/Mappers -> pure domain helpers.

import type {
  DashboardDateRangePreset,
  ResolvedDateWindow,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Validates both YYYY-MM-DD syntax and real Gregorian calendar existence (rejects 2026-02-31). */
export function isValidCivilDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

/** Converts SQL numeric/bigint strings into safe finite integers. */
export function toSafeInt(value: number | string | null | undefined): number {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? Math.trunc(num) : 0;
}

/** Converts SQL numeric/bigint strings into safe non-negative integers. */
export function toNonNegativeInt(value: number | string | null | undefined): number {
  return Math.max(0, toSafeInt(value));
}

/** Computes rounded 1-decimal percentage ratio safely (0 when denominator <= 0). */
export function computePercentChange(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** Computes rounded 1-decimal churn percentage clamped to [0, 100]. */
export function computeChurnRate(churnedCount: number, totalMembers: number): number {
  if (totalMembers <= 0 || churnedCount <= 0) return 0;
  return Math.min(100, Math.round((churnedCount / totalMembers) * 1000) / 10);
}

/** Returns YYYY-MM prefix shifted by deltaMonths from a civil YYYY-MM-DD anchor. */
export function shiftMonthPrefix(civilDate: string, deltaMonths: number): string {
  const year = Number(civilDate.slice(0, 4));
  const month = Number(civilDate.slice(5, 7)) - 1;
  const shifted = new Date(Date.UTC(year, month + deltaMonths, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Adds whole calendar days to a civil YYYY-MM-DD string in UTC. */
export function addDaysCivil(civilDate: string, days: number): string {
  const ms = Date.parse(`${civilDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(ms)) return civilDate.slice(0, 10);
  return new Date(ms + days * 86_400_000).toISOString().slice(0, 10);
}

function lastDayOfMonth(yearMonth: string): string {
  const year = Number(yearMonth.slice(0, 4));
  const month = Number(yearMonth.slice(5, 7));
  const end = new Date(Date.UTC(year, month, 0));
  return end.toISOString().slice(0, 10);
}

/** Resolves tenant-timezone date window for dashboard queries; returns null for invalid custom bounds. */
export function resolveDateWindow(
  range: DashboardDateRangePreset,
  todayDate: string,
  timezone: string,
  customStart?: string,
  customEnd?: string,
): ResolvedDateWindow | null {
  const monthPrefix = todayDate.slice(0, 7);
  const prevMonthPrefix = shiftMonthPrefix(todayDate, -1);

  if (range === 'custom') {
    const start = customStart?.trim() ?? `${monthPrefix}-01`;
    const end = customEnd?.trim() ?? todayDate;
    if (!isValidCivilDate(start) || !isValidCivilDate(end) || start > end) {
      return null;
    }
    return { range, startDate: start, endDate: end, todayDate, timezone, monthPrefix, prevMonthPrefix };
  }
  if (range === 'last_month') {
    return { range, startDate: `${prevMonthPrefix}-01`, endDate: lastDayOfMonth(prevMonthPrefix), todayDate, timezone, monthPrefix, prevMonthPrefix };
  }
  if (range === 'last_3_months') {
    const startPrefix = shiftMonthPrefix(todayDate, -2);
    return { range, startDate: `${startPrefix}-01`, endDate: todayDate, todayDate, timezone, monthPrefix, prevMonthPrefix };
  }
  if (range === 'this_year') {
    return { range, startDate: `${todayDate.slice(0, 4)}-01-01`, endDate: todayDate, todayDate, timezone, monthPrefix, prevMonthPrefix };
  }
  return { range: 'this_month', startDate: `${monthPrefix}-01`, endDate: todayDate, todayDate, timezone, monthPrefix, prevMonthPrefix };
}

/** Normalizes optional trimmed string query param, turning blanks into undefined. */
export function normalizeOptionalText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
