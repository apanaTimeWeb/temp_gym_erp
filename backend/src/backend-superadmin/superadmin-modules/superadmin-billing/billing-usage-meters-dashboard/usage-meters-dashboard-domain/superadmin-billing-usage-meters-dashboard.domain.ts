// RESPONSIBILITY: Pure deterministic date-window, safe integer, and MB-to-GB helpers for billing-usage-meters-dashboard (Rule 71).
// FLOW: QueryService & Mapper -> pure functions (zero NestJS/DB/IO imports).

import {
  SUPERADMIN_USAGE_METERS_ERROR_CODES,
  SUPERADMIN_USAGE_METERS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-constants/superadmin-billing-usage-meters-dashboard.constants';
import { SuperadminUsageMeterInvalidRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-exceptions/superadmin-billing-usage-meters-dashboard.exceptions';

import type {
  NormalizedUsageDateBounds,
  UsageMeterDateRange,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-types/superadmin-billing-usage-meters-dashboard.types';

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Validates YYYY-MM-DD calendar date strictly (rejects impossible dates like 2026-02-30). */
export function isValidCalendarDate(value: string): boolean {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() + 1 === month &&
    probe.getUTCDate() === day
  );
}

function toUtcDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Resolves FE date presets (this_month, this_week Mon-Sun, custom) into bounded inclusive YYYY-MM-DD dates. */
export function resolveUsageDateBounds(input: {
  range?: UsageMeterDateRange;
  from?: string;
  to?: string;
  now?: Date;
}): NormalizedUsageDateBounds {
  const now = input.now ?? new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  let fromDate = input.from;
  let toDate = input.to;
  const mode = input.range ?? 'this_month';

  if (mode === 'this_week' && !fromDate && !toDate) {
    const mondayOffset = (today.getUTCDay() + 6) % 7;
    const start = new Date(today.getTime() - mondayOffset * MS_PER_DAY);
    const end = new Date(start.getTime() + 6 * MS_PER_DAY);
    fromDate = toUtcDateString(start);
    toDate = toUtcDateString(end);
  } else if (mode === 'this_month' && !fromDate && !toDate) {
    fromDate = toUtcDateString(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)));
    toDate = toUtcDateString(today);
  } else if (mode === 'custom') {
    fromDate =
      fromDate ??
      toUtcDateString(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)));
    toDate = toDate ?? toUtcDateString(today);
  }

  const resolvedFrom =
    fromDate ?? toUtcDateString(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)));
  const resolvedTo = toDate ?? toUtcDateString(today);

  if (!isValidCalendarDate(resolvedFrom) || !isValidCalendarDate(resolvedTo)) {
    throw new SuperadminUsageMeterInvalidRangeException(
      'from and to must be valid YYYY-MM-DD calendar dates.',
    );
  }
  if (resolvedFrom > resolvedTo) {
    throw new SuperadminUsageMeterInvalidRangeException('from date must not be after to date.');
  }
  const spanDays =
    Math.floor(
      (Date.parse(`${resolvedTo}T00:00:00Z`) - Date.parse(`${resolvedFrom}T00:00:00Z`)) /
        MS_PER_DAY,
    ) + 1;
  if (spanDays > SUPERADMIN_USAGE_METERS_LIMITS.MAX_RANGE_DAYS) {
    throw new SuperadminUsageMeterInvalidRangeException(
      `Date range must not exceed ${SUPERADMIN_USAGE_METERS_LIMITS.MAX_RANGE_DAYS} days.`,
    );
  }
  return { fromDate: resolvedFrom, toDate: resolvedTo };
}

/** Converts PostgreSQL bigint/integer values into non-negative safe JS integers. */
export function toNonNegativeSafeInt(raw: string | number, label: string): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || !Number.isSafeInteger(num) || num < 0) {
    throw new SuperadminUsageMeterInvalidRangeException(
      `${label} is out of safe non-negative integer range.`,
      SUPERADMIN_USAGE_METERS_ERROR_CODES.VALUE_OUT_OF_RANGE,
    );
  }
  return num;
}

/** Converts integer MB meter values cleanly to GB rounded to 2 decimal places. */
export function megabytesToGb(rawMb: string | number): number {
  const mb = typeof rawMb === 'number' ? rawMb : Number(rawMb);
  if (!Number.isFinite(mb) || mb <= 0) return 0;
  return Math.round((mb / SUPERADMIN_USAGE_METERS_LIMITS.MB_PER_GB) * 100) / 100;
}
