// RESPONSIBILITY: Pure domain helpers for scope/branch invariants, history entries, phone masking, and tenant-timezone month bounds (zero ORM deps).
// FLOW: Services/Mappers -> pure helpers -> deterministic validated outputs.

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import {
  BLACKLIST_LIMITS,
  BLACKLIST_PATTERNS,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';
import { BlacklistInvalidScopeBranchesException } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-exceptions/admin-members-blacklist-management.exceptions';
import {
  BlacklistScope,
  type BlacklistHistoryRecord,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';

/** Enforces strict FE/BE invariant: GLOBAL => ["all"]; SPECIFIC => unique branch UUIDs without "all". */
export function normalizeScopeBranches(
  scope: BlacklistScope,
  rawAssigned: readonly string[],
): string[] {
  const cleaned = Array.from(
    new Set(rawAssigned.map((v) => v.trim()).filter((v) => v.length > 0)),
  );
  if (scope === BlacklistScope.GLOBAL) {
    if (cleaned.length !== 1 || cleaned[0] !== BLACKLIST_LIMITS.ALL_SENTINEL) {
      throw new BlacklistInvalidScopeBranchesException();
    }
    return [BLACKLIST_LIMITS.ALL_SENTINEL];
  }
  if (
    cleaned.length === 0 ||
    cleaned.includes(BLACKLIST_LIMITS.ALL_SENTINEL) ||
    cleaned.length > BLACKLIST_LIMITS.MAX_ASSIGNED_BRANCHES ||
    !cleaned.every((id) => BLACKLIST_PATTERNS.UUID.test(id))
  ) {
    throw new BlacklistInvalidScopeBranchesException();
  }
  return cleaned;
}

/** Appends one immutable lifecycle record onto blacklist entry history. */
export function appendBlacklistHistory(
  existing: readonly BlacklistHistoryRecord[] | null | undefined,
  entry: BlacklistHistoryRecord,
): BlacklistHistoryRecord[] {
  const list = Array.isArray(existing) ? [...existing] : [];
  list.push(entry);
  return list;
}

/** Computes current calendar month `[monthStart, monthEnd]` in tenant `business_timezone` (Rules 71, 124). */
export function computeTenantMonthBounds(
  now: Date,
  rawTimezone: string | null | undefined,
): { monthStart: string; monthEnd: string } {
  const tz =
    rawTimezone && isValidIanaTimezone(rawTimezone)
      ? rawTimezone
      : BLACKLIST_LIMITS.DEFAULT_TIMEZONE;
  const today = formatDateInTimezone(now, tz);
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  return {
    monthStart: `${today.slice(0, 7)}-01`,
    monthEnd: new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10),
  };
}

/** Masks member phone matching FE `maskSensitiveData`: first 2 + `****` + last 4 digits. */
export function maskBlacklistPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  return digits.length < 6 ? '****' : `${digits.slice(0, 2)}****${digits.slice(-4)}`;
}

/** Formats Date or SQL date/timestamp into civil `YYYY-MM-DD` string. */
export function formatCivilDate(value: Date | string | null | undefined): string {
  if (!value) return '';
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
  return value.length >= 10 ? value.slice(0, 10) : value;
}

/** Detects PostgreSQL unique constraint violation (`23505`). */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}
