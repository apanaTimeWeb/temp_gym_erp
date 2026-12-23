// RESPONSIBILITY: Pure UTC date-window resolver for cancellation report presets and custom bounds (Rules 24, 94).
// FLOW: QueryService -> resolveCancellationUtcWindow() -> half-open [rangeStart, rangeEnd) UTC interval.

import { SuperadminCancellationsInvalidDateRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-exceptions/superadmin-analytics-reports-cancellations.exceptions';

import type { CancellationDatePreset } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-constants/superadmin-analytics-reports-cancellations.constants';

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

/** Resolves UTC half-open [rangeStart, rangeEnd) bounds; rejects impossible or inverted custom ranges. */
export function resolveCancellationUtcWindow(
  preset: CancellationDatePreset,
  startDate: string | undefined,
  endDate: string | undefined,
  now = new Date(),
): { rangeStart: Date; rangeEnd: Date } {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const tomorrow = nextUtcDay(now);

  if (preset === 'CUSTOM' || startDate || endDate) {
    if (!startDate || !endDate || !isRealIsoDate(startDate) || !isRealIsoDate(endDate)) {
      throw new SuperadminCancellationsInvalidDateRangeException();
    }
    if (startDate > endDate) {
      throw new SuperadminCancellationsInvalidDateRangeException();
    }
    return {
      rangeStart: new Date(`${startDate}T00:00:00.000Z`),
      rangeEnd: nextUtcDay(new Date(`${endDate}T00:00:00.000Z`)),
    };
  }
  if (preset === 'LAST_MONTH') {
    return { rangeStart: utcMonthStart(year, month - 1), rangeEnd: utcMonthStart(year, month) };
  }
  if (preset === 'LAST_3_MONTHS') {
    return { rangeStart: utcMonthStart(year, month - 2), rangeEnd: tomorrow };
  }
  if (preset === 'LAST_6_MONTHS') {
    return { rangeStart: utcMonthStart(year, month - 5), rangeEnd: tomorrow };
  }
  if (preset === 'THIS_YEAR') {
    return { rangeStart: utcMonthStart(year, 0), rangeEnd: tomorrow };
  }
  return { rangeStart: utcMonthStart(year, month), rangeEnd: tomorrow };
}
