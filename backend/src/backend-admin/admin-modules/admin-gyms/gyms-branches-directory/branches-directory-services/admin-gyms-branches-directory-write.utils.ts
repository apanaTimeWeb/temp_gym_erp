// RESPONSIBILITY: Pure validation and projection helpers for branch create/update/status orchestration (Rules 71, 75, 85).
// FLOW: OrchestratorService -> write.utils -> Mapper / Typed exceptions.

import { BranchStatus } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';
import {
  AdminGymsBranchesDirectoryInvalidTimeRangeException,
  AdminGymsBranchesDirectoryInvalidTimezoneException,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-exceptions/admin-gyms-branches-directory.exceptions';

import type { PersistedBranchRow } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-types/admin-gyms-branches-directory-write.types';
import type { RawBranchSummaryRow } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-types/admin-gyms-branches-directory.types';

/** Detects PostgreSQL unique constraint violations (23505) on raw or wrapped driver errors. */
export function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}

/** Verifies an IANA timezone identifier via runtime Intl.DateTimeFormat (Rule 71). */
export function assertValidBranchTimezone(timezone: string): void {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
  } catch {
    throw new AdminGymsBranchesDirectoryInvalidTimezoneException(timezone);
  }
}

/** Rejects identical opening and closing hours while permitting overnight 24-hour schedules. */
export function assertValidBranchTimePair(
  openingTime: string | null | undefined,
  closingTime: string | null | undefined,
): void {
  if (openingTime && closingTime && openingTime === closingTime) {
    throw new AdminGymsBranchesDirectoryInvalidTimeRangeException();
  }
}

/** Converts a newly persisted branch row into a zero-aggregate RawBranchSummaryRow for DTO mapping. */
export function toZeroAggregateSummaryRow(row: PersistedBranchRow): RawBranchSummaryRow {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    gst_number: row.gst_number,
    phone: row.phone,
    email: row.email,
    address: row.address,
    city: row.city,
    state: row.state,
    opening_time: row.opening_time,
    closing_time: row.closing_time,
    max_capacity: row.max_capacity,
    timezone: row.timezone,
    currency: row.currency,
    is_primary: row.is_primary,
    is_active: row.is_active,
    gross_revenue_minor: '0',
    refunds_minor: '0',
    expenses_minor: '0',
    students_count: 0,
    staff_count: 0,
    current_occupancy: 0,
  };
}

/** Builds a redacted metadata snapshot persisted to audit_logs (zero contact PII, Rule 30). */
export function buildBranchAuditSnapshot(row: PersistedBranchRow): Record<string, unknown> {
  return {
    code: row.code,
    name: row.name,
    city: row.city,
    state: row.state,
    openingTime: row.opening_time,
    closingTime: row.closing_time,
    maxCapacity: row.max_capacity,
    timezone: row.timezone,
    currency: row.currency,
    isPrimary: row.is_primary,
    status: row.is_active ? BranchStatus.ACTIVE : BranchStatus.INACTIVE,
  };
}
