// RESPONSIBILITY: Pure framework-free domain model and workflow helpers for grievance-resolution (Rules 71, 89, 124).
// FLOW: Repositories/Services -> pure domain rules (zero TypeORM/NestJS imports).

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import {
  GrievanceDateFilter,
  GRIEVANCE_LIMITS,
  RESOLVABLE_GRIEVANCE_STATUSES,
  TERMINAL_GRIEVANCE_STATUSES,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution.constants';

import type {
  GrievanceCategory,
  GrievanceStatus,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';
import type { GrievanceDateBounds } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-types/manager-grievance-resolution.types';

/** Pure domain model decoupled from ORM entity decorators (Rule 89). */
export interface GrievanceDomainModel {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly memberId: string | null;
  readonly memberName: string;
  readonly category: GrievanceCategory;
  readonly subject: string;
  readonly description: string;
  readonly status: GrievanceStatus;
  readonly resolutionNote: string | null;
  readonly resolvedById: string | null;
  readonly createdAt: Date;
  readonly resolvedAt: Date | null;
  readonly updatedAt: Date;
}

/** Validates that a YYYY-MM-DD string represents a real calendar date (rejects e.g. 2026-02-31). */
export function isValidGrievanceCivilDate(value: string): boolean {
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

/** Shifts a YYYY-MM-DD calendar date by signed delta days without local timezone drift. */
function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y = 1970, m = 1, d = 1] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

/** Resolves preset or explicit date bounds strictly in tenant IANA business timezone (Rules 71, 124). */
export function resolveGrievanceDateBounds(
  preset: GrievanceDateFilter | undefined,
  startDate: string | undefined,
  endDate: string | undefined,
  timezone: string,
  now: Date = new Date(),
): GrievanceDateBounds {
  if (startDate || endDate) return { startDate, endDate };
  if (!preset || preset === GrievanceDateFilter.ALL) return {};

  const today = formatDateInTimezone(now, timezone);
  const [year = 1970] = today.split('-').map(Number);

  if (preset === GrievanceDateFilter.THIS_MONTH) {
    return { startDate: `${today.slice(0, 7)}-01`, endDate: today };
  }
  if (preset === GrievanceDateFilter.LAST_MONTH) {
    const prevEnd = shiftIsoDate(`${today.slice(0, 7)}-01`, -1);
    return { startDate: `${prevEnd.slice(0, 7)}-01`, endDate: prevEnd };
  }
  if (preset === GrievanceDateFilter.THIS_YEAR) {
    return {
      startDate: `${String(year).padStart(4, '0')}-01-01`,
      endDate: `${String(year).padStart(4, '0')}-12-31`,
    };
  }
  return {};
}

/** Returns true strictly when a ticket status is eligible for resolution/closing. */
export function canResolveGrievanceStatus(status: GrievanceStatus): boolean {
  return RESOLVABLE_GRIEVANCE_STATUSES.includes(status);
}

/** Returns true when a ticket is already in a terminal CLOSED/RESOLVED state. */
export function isTerminalGrievanceStatus(status: GrievanceStatus): boolean {
  return TERMINAL_GRIEVANCE_STATUSES.includes(status);
}

/** Derives a safe non-empty subject line (max 160 chars) from issue text when omitted. */
export function deriveGrievanceSubject(issue: string, explicitSubject?: string): string {
  const source = (explicitSubject && explicitSubject.trim().length > 0 ? explicitSubject : issue).trim();
  return source.slice(0, GRIEVANCE_LIMITS.MAX_SUBJECT_LENGTH);
}
