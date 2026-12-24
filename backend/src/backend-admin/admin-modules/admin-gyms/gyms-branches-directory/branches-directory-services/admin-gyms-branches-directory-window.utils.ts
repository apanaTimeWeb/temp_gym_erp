// RESPONSIBILITY: Resolves tenant-timezone YYYY-MM-DD reporting windows for branch financial aggregates (Rules 71, 80, 124).
// FLOW: QueryService -> resolveBranchDateWindow() -> validated { startDate, endDate, startInstantUtc, endExclusiveInstantUtc }.

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import {
  BRANCH_DIRECTORY_LIMITS,
  BranchTimeRange,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';
import { AdminGymsBranchesDirectoryInvalidDateRangeException } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-exceptions/admin-gyms-branches-directory.exceptions';

import type { ResolvedBranchDateWindow } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-types/admin-gyms-branches-directory.types';

const MS_PER_DAY = 86_400_000;

function isValidCalendarDate(dateStr: string): boolean {
  const parts = dateStr.split('-').map((p) => Number.parseInt(p, 10));
  const [year, month, day] = parts;
  if (!year || !month || !day) return false;
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

function addDaysToDateOnly(dateStr: string, days: number): string {
  const parts = dateStr.split('-').map((p) => Number.parseInt(p, 10));
  const [year, month, day] = parts;
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, (day ?? 1) + days));
  return utc.toISOString().slice(0, 10);
}

function diffDaysInclusive(startDate: string, endDate: string): number {
  const s = Date.parse(`${startDate}T00:00:00.000Z`);
  const e = Date.parse(`${endDate}T00:00:00.000Z`);
  return Math.floor((e - s) / MS_PER_DAY) + 1;
}

/**
 * Resolves a validated YYYY-MM-DD reporting window anchored strictly to the branch/tenant IANA timezone.
 *
 * @param range - Requested time range (`weekly`, `monthly`, `yearly`, or `custom`).
 * @param startDate - Optional YYYY-MM-DD inclusive start date (required when `range=custom`).
 * @param endDate - Optional YYYY-MM-DD inclusive end date (required when `range=custom`).
 * @param timezone - Branch IANA timezone (defaults to `Asia/Kolkata` when invalid or omitted).
 * @param now - Reference UTC instant (injectable for deterministic unit testing).
 * @throws AdminGymsBranchesDirectoryInvalidDateRangeException when custom bounds are missing, impossible, inverted, or oversized.
 */
export function resolveBranchDateWindow(
  range: BranchTimeRange,
  startDate: string | undefined,
  endDate: string | undefined,
  timezone: string = BRANCH_DIRECTORY_LIMITS.DEFAULT_TIMEZONE,
  now: Date = new Date(),
): ResolvedBranchDateWindow {
  const safeTz = isValidIanaTimezone(timezone) ? timezone : BRANCH_DIRECTORY_LIMITS.DEFAULT_TIMEZONE;
  const today = formatDateInTimezone(now, safeTz);

  let resolvedStart = `${today.slice(0, 7)}-01`;
  let resolvedEnd = today;

  if (range === BranchTimeRange.WEEKLY) {
    resolvedStart = addDaysToDateOnly(today, -(BRANCH_DIRECTORY_LIMITS.WEEKLY_WINDOW_DAYS - 1));
  } else if (range === BranchTimeRange.YEARLY) {
    resolvedStart = `${today.slice(0, 4)}-01-01`;
  } else if (range === BranchTimeRange.CUSTOM) {
    if (!startDate || !endDate || !isValidCalendarDate(startDate) || !isValidCalendarDate(endDate)) {
      throw new AdminGymsBranchesDirectoryInvalidDateRangeException(
        'A valid startDate and endDate (YYYY-MM-DD) are required for custom range.',
      );
    }
    if (startDate > endDate) {
      throw new AdminGymsBranchesDirectoryInvalidDateRangeException(
        'startDate must be on or before endDate.',
      );
    }
    if (diffDaysInclusive(startDate, endDate) > BRANCH_DIRECTORY_LIMITS.MAX_CUSTOM_RANGE_DAYS) {
      throw new AdminGymsBranchesDirectoryInvalidDateRangeException(
        `Custom date range cannot exceed ${BRANCH_DIRECTORY_LIMITS.MAX_CUSTOM_RANGE_DAYS} days.`,
      );
    }
    resolvedStart = startDate;
    resolvedEnd = endDate;
  }

  return {
    range,
    startDate: resolvedStart,
    endDate: resolvedEnd,
    todayInBranchTz: today,
    timezone: safeTz,
    startInstantUtc: new Date(`${resolvedStart}T00:00:00.000Z`),
    endExclusiveInstantUtc: new Date(`${addDaysToDateOnly(resolvedEnd, 1)}T00:00:00.000Z`),
  };
}
