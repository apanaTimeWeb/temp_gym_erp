// RESPONSIBILITY: Pure UTC date-window resolver for revenue report presets and bounded custom ranges (Rules 24, 94).
// FLOW: QueryService -> resolveRevenueUtcWindow() -> half-open [rangeStart, rangeEnd) with 60-month seriesStart cap.

import { REPORTS_MAX_SERIES_MONTHS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-constants/superadmin-analytics-reports-center.constants';
import { SuperadminReportsCenterInvalidDateRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-exceptions/superadmin-analytics-reports-center.exceptions';

import type { ReportDatePreset } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-constants/superadmin-analytics-reports-center.constants';
import type { RevenueUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-types/superadmin-analytics-reports-center.types';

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

function clampSeriesStart(rangeStart: Date, rangeEnd: Date): Date {
  const lastInclusive = new Date(rangeEnd.getTime() - 1);
  const earliestAllowed = utcMonthStart(
    lastInclusive.getUTCFullYear(),
    lastInclusive.getUTCMonth() - (REPORTS_MAX_SERIES_MONTHS - 1),
  );
  const normalizedStart = utcMonthStart(rangeStart.getUTCFullYear(), rangeStart.getUTCMonth());
  return normalizedStart < earliestAllowed ? earliestAllowed : normalizedStart;
}

/** Resolves UTC half-open [rangeStart, rangeEnd) bounds; rejects impossible/inverted custom ranges and caps series at 60 months. */
export function resolveRevenueUtcWindow(
  preset: ReportDatePreset,
  startDate: string | undefined,
  endDate: string | undefined,
  now = new Date(),
): RevenueUtcWindow {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const tomorrow = nextUtcDay(now);

  let rangeStart: Date;
  let rangeEnd: Date;

  if (preset === 'CUSTOM' || startDate || endDate) {
    if (!startDate || !endDate || !isRealIsoDate(startDate) || !isRealIsoDate(endDate)) {
      throw new SuperadminReportsCenterInvalidDateRangeException();
    }
    if (startDate > endDate) {
      throw new SuperadminReportsCenterInvalidDateRangeException();
    }
    rangeStart = new Date(`${startDate}T00:00:00.000Z`);
    rangeEnd = nextUtcDay(new Date(`${endDate}T00:00:00.000Z`));
  } else if (preset === 'LAST_MONTH') {
    rangeStart = utcMonthStart(year, month - 1);
    rangeEnd = utcMonthStart(year, month);
  } else if (preset === 'LAST_3_MONTHS') {
    rangeStart = utcMonthStart(year, month - 2);
    rangeEnd = tomorrow;
  } else if (preset === 'LAST_6_MONTHS') {
    rangeStart = utcMonthStart(year, month - 5);
    rangeEnd = tomorrow;
  } else if (preset === 'THIS_YEAR') {
    rangeStart = utcMonthStart(year, 0);
    rangeEnd = tomorrow;
  } else {
    rangeStart = utcMonthStart(year, month);
    rangeEnd = tomorrow;
  }

  return {
    rangeStart,
    seriesStart: clampSeriesStart(rangeStart, rangeEnd),
    rangeEnd,
  };
}
