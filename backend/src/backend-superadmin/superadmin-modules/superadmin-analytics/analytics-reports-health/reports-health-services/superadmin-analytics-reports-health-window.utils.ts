// RESPONSIBILITY: Pure UTC calendar date-window resolver for tenant health usage metering bounds (Rules 24, 94).
// FLOW: QueryService -> resolveHealthDateBounds() -> inclusive YYYY-MM-DD startDate/endDate.

import { SuperadminHealthInvalidDateRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-exceptions/superadmin-analytics-reports-health.exceptions';

import type { HealthDatePreset } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-constants/superadmin-analytics-reports-health.constants';

function isRealIsoDate(dateOnly: string): boolean {
  const parsed = new Date(`${dateOnly}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === dateOnly;
}

function toUtcIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function utcMonthStart(year: number, monthIndex: number): Date {
  return new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
}

/** Resolves inclusive UTC YYYY-MM-DD bounds; rejects missing, impossible, or inverted custom dates. */
export function resolveHealthDateBounds(
  preset: HealthDatePreset,
  startDate: string | undefined,
  endDate: string | undefined,
  now = new Date(),
): { startDate: string; endDate: string } {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const todayStr = toUtcIsoDate(now);

  if (preset === 'CUSTOM' || startDate || endDate) {
    if (!startDate || !endDate || !isRealIsoDate(startDate) || !isRealIsoDate(endDate)) {
      throw new SuperadminHealthInvalidDateRangeException();
    }
    if (startDate > endDate) {
      throw new SuperadminHealthInvalidDateRangeException();
    }
    return { startDate, endDate };
  }
  if (preset === 'LAST_MONTH') {
    const prevEnd = new Date(Date.UTC(year, month, 0, 0, 0, 0, 0));
    return {
      startDate: toUtcIsoDate(utcMonthStart(year, month - 1)),
      endDate: toUtcIsoDate(prevEnd),
    };
  }
  if (preset === 'LAST_3_MONTHS') {
    return { startDate: toUtcIsoDate(utcMonthStart(year, month - 2)), endDate: todayStr };
  }
  if (preset === 'LAST_6_MONTHS') {
    return { startDate: toUtcIsoDate(utcMonthStart(year, month - 5)), endDate: todayStr };
  }
  if (preset === 'THIS_YEAR') {
    return { startDate: toUtcIsoDate(utcMonthStart(year, 0)), endDate: todayStr };
  }
  return { startDate: toUtcIsoDate(utcMonthStart(year, month)), endDate: todayStr };
}
