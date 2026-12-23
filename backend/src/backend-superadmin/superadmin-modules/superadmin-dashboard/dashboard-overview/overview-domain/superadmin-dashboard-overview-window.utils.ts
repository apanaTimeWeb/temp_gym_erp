// RESPONSIBILITY: Pure UTC date-window resolver for dashboard presets and custom bounds (Rules 24, 94).
// FLOW: QueryService -> resolveDashboardUtcWindow() -> half-open [start, end) UTC windows with zero DST drift.

import {
  DASHBOARD_LIMITS,
  type DashboardTimeRange,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-constants/superadmin-dashboard-overview.constants';
import { SuperadminDashboardInvalidDateRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview.exceptions';

import type { DashboardUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview.types';

function isRealIsoDate(dateOnly: string): boolean {
  const parsed = new Date(`${dateOnly}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === dateOnly;
}

function utcMonthStart(year: number, monthIndex: number): Date {
  return new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
}

function nextUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1, 0, 0, 0, 0),
  );
}

/**
 * Resolves current and equal-length previous UTC comparison windows for any supported preset.
 * @param range - Validated dashboard time-range preset.
 * @param startDate - Optional YYYY-MM-DD custom start date.
 * @param endDate - Optional YYYY-MM-DD custom end date.
 * @param now - Reference UTC clock timestamp.
 * @param earliestStart - Optional earliest subscription timestamp for yearly all-time preset.
 * @returns Half-open UTC window bounds.
 * @throws SuperadminDashboardInvalidDateRangeException when custom bounds are malformed or reversed.
 */
export function resolveDashboardUtcWindow(
  range: DashboardTimeRange,
  startDate: string | undefined,
  endDate: string | undefined,
  now = new Date(),
  earliestStart: Date | null = null,
): DashboardUtcWindow {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const tomorrow = nextUtcDay(now);

  let rangeStart: Date;
  let rangeEnd: Date;
  let seriesStart: Date;

  if (range === 'custom') {
    if (startDate && !isRealIsoDate(startDate))
      throw new SuperadminDashboardInvalidDateRangeException();
    if (endDate && !isRealIsoDate(endDate))
      throw new SuperadminDashboardInvalidDateRangeException();
    if (startDate && endDate && startDate > endDate) {
      throw new SuperadminDashboardInvalidDateRangeException();
    }
    rangeStart = startDate ? new Date(`${startDate}T00:00:00.000Z`) : utcMonthStart(year, month);
    rangeEnd = endDate ? nextUtcDay(new Date(`${endDate}T00:00:00.000Z`)) : tomorrow;
    if (rangeStart >= rangeEnd) throw new SuperadminDashboardInvalidDateRangeException();
    seriesStart = utcMonthStart(rangeStart.getUTCFullYear(), rangeStart.getUTCMonth());
  } else if (range === 'last_month') {
    rangeStart = utcMonthStart(year, month - 1);
    rangeEnd = utcMonthStart(year, month);
    seriesStart = rangeStart;
  } else if (range === 'last_3_months') {
    rangeStart = utcMonthStart(year, month - 2);
    rangeEnd = tomorrow;
    seriesStart = rangeStart;
  } else if (range === 'last_6_months') {
    rangeStart = utcMonthStart(year, month - 5);
    rangeEnd = tomorrow;
    seriesStart = rangeStart;
  } else if (range === 'this_year') {
    rangeStart = utcMonthStart(year, 0);
    rangeEnd = tomorrow;
    seriesStart = rangeStart;
  } else if (range === 'monthly') {
    rangeStart = utcMonthStart(year, month - 11);
    rangeEnd = tomorrow;
    seriesStart = rangeStart;
  } else if (range === 'yearly') {
    const capStart = utcMonthStart(year, month - (DASHBOARD_LIMITS.MAX_SERIES_MONTHS - 1));
    const candidate = earliestStart
      ? utcMonthStart(earliestStart.getUTCFullYear(), earliestStart.getUTCMonth())
      : utcMonthStart(year, month - 11);
    rangeStart = candidate < capStart ? capStart : candidate;
    rangeEnd = tomorrow;
    seriesStart = rangeStart;
  } else {
    rangeStart = utcMonthStart(year, month);
    rangeEnd = tomorrow;
    seriesStart = rangeStart;
  }

  const durationMs = Math.max(86_400_000, rangeEnd.getTime() - rangeStart.getTime());
  const prevEnd = new Date(rangeStart.getTime());
  const prevStart = new Date(rangeStart.getTime() - durationMs);
  return { rangeStart, rangeEnd, prevStart, prevEnd, seriesStart };
}
