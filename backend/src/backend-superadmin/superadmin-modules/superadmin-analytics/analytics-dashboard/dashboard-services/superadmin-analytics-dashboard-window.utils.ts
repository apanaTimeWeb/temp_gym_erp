// RESPONSIBILITY: Pure UTC date-window resolver for analytics presets and custom bounds (Rules 24, 94).
// FLOW: QueryService -> resolveAnalyticsUtcWindow() -> half-open [start, end) UTC windows with zero DST drift.

import { ANALYTICS_MAX_SERIES_MONTHS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-constants/superadmin-analytics-dashboard.constants';
import { SuperadminAnalyticsInvalidDateRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-exceptions/superadmin-analytics-dashboard.exceptions';

import type { AnalyticsTimeRange } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-constants/superadmin-analytics-dashboard.constants';
import type { AnalyticsUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-types/superadmin-analytics-dashboard.types';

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

/** Resolves current and previous UTC comparison windows for any supported analytics preset. */
export function resolveAnalyticsUtcWindow(
  timeRange: AnalyticsTimeRange,
  customStart: string | undefined,
  customEnd: string | undefined,
  now = new Date(),
  earliestSubMonth: Date | null = null,
): AnalyticsUtcWindow {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const tomorrow = nextUtcDay(now);

  let rangeStart: Date;
  let rangeEnd: Date;
  let seriesStart: Date;

  if (timeRange === 'custom') {
    if (!customStart || !customEnd || !isRealIsoDate(customStart) || !isRealIsoDate(customEnd)) {
      throw new SuperadminAnalyticsInvalidDateRangeException();
    }
    if (customStart > customEnd) {
      throw new SuperadminAnalyticsInvalidDateRangeException();
    }
    rangeStart = new Date(`${customStart}T00:00:00.000Z`);
    rangeEnd = nextUtcDay(new Date(`${customEnd}T00:00:00.000Z`));
    seriesStart = utcMonthStart(rangeStart.getUTCFullYear(), rangeStart.getUTCMonth());
  } else if (timeRange === 'last_month') {
    rangeStart = utcMonthStart(year, month - 1);
    rangeEnd = utcMonthStart(year, month);
    seriesStart = rangeStart;
  } else if (timeRange === 'last_3_months') {
    rangeStart = utcMonthStart(year, month - 2);
    rangeEnd = tomorrow;
    seriesStart = rangeStart;
  } else if (timeRange === 'last_6_months') {
    rangeStart = utcMonthStart(year, month - 5);
    rangeEnd = tomorrow;
    seriesStart = rangeStart;
  } else if (timeRange === 'this_year') {
    rangeStart = utcMonthStart(year, 0);
    rangeEnd = tomorrow;
    seriesStart = rangeStart;
  } else if (timeRange === 'monthly') {
    rangeStart = utcMonthStart(year, month - 11);
    rangeEnd = tomorrow;
    seriesStart = rangeStart;
  } else if (timeRange === 'yearly') {
    const capStart = utcMonthStart(year, month - (ANALYTICS_MAX_SERIES_MONTHS - 1));
    const candidate = earliestSubMonth
      ? utcMonthStart(earliestSubMonth.getUTCFullYear(), earliestSubMonth.getUTCMonth())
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
