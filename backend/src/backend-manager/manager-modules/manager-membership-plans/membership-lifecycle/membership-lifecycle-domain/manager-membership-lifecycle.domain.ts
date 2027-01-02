// RESPONSIBILITY: Pure framework-free domain calculations for membership-lifecycle (Rules 71, 89, 109).
// FLOW: Repositories/Services -> pure domain rules (zero TypeORM/NestJS imports).

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import { MEMBERSHIP_LIMITS } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';

import type { RawMembershipPlanRow } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';

/** Escapes PostgreSQL ILIKE wildcard metacharacters (`\`, `%`, `_`). */
export function escapeIlikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/** Validates that a YYYY-MM-DD string represents a real civil calendar date (rejects e.g. 2026-02-31). */
export function isValidMembershipCivilDate(value: string): boolean {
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

/** Adds calendar days to a YYYY-MM-DD date string without local timezone drift. */
export function addCalendarDays(isoDate: string, days: number): string {
  const [y = 1970, m = 1, d = 1] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + Math.max(0, Math.trunc(days)));
  return dt.toISOString().slice(0, 10);
}

/** Computes whole calendar days between two YYYY-MM-DD dates (clamped >= 0). */
export function diffCalendarDays(fromIsoDate: string, toIsoDate: string): number {
  const [fy = 1970, fm = 1, fd = 1] = fromIsoDate.split('-').map(Number);
  const [ty = 1970, tm = 1, td = 1] = toIsoDate.split('-').map(Number);
  const fromMs = Date.UTC(fy, fm - 1, fd);
  const toMs = Date.UTC(ty, tm - 1, td);
  return Math.max(0, Math.round((toMs - fromMs) / 86_400_000));
}

/** Converts tax percentage (0..100) to integer basis points (0..10000) once at boundary. */
export function taxPercentToBps(taxRate?: number): number {
  if (taxRate === undefined || !Number.isFinite(taxRate)) return 0;
  return Math.max(0, Math.min(10000, Math.round(taxRate * 100)));
}

/** Extracts authoritative positive integer minor-unit base price from a plan row (Rule 109). */
export function resolveAuthoritativePlanPriceMinor(plan: RawMembershipPlanRow): number {
  const candidate = plan.price_1_month_minor > 0 ? plan.price_1_month_minor : plan.price_minor;
  const minor = Math.trunc(Number(candidate));
  return Number.isFinite(minor) && minor > 0 ? minor : 0;
}

/** Computes server-authoritative membership charge including optional joining fee and integer BPS GST (Rule 109). */
export function computeMembershipChargeMinor(
  plan: RawMembershipPlanRow,
  includeJoiningFee: boolean,
): { baseMinor: number; joiningFeeMinor: number; gstMinor: number; taxRateBps: number; totalMinor: number } {
  const baseMinor = resolveAuthoritativePlanPriceMinor(plan);
  const joiningFeeMinor = includeJoiningFee ? Math.max(0, Math.trunc(Number(plan.joining_fee_minor ?? 0))) : 0;
  const taxRateBps = Math.max(0, Math.min(10000, Math.trunc(Number(plan.tax_rate_bps ?? 0))));
  const subtotalMinor = baseMinor + joiningFeeMinor;
  const gstMinor = Math.round((subtotalMinor * taxRateBps) / 10_000);
  return { baseMinor, joiningFeeMinor, gstMinor, taxRateBps, totalMinor: subtotalMinor + gstMinor };
}

/** Checks whether an ISO YYYY-MM-DD expiry date falls within the tenant-TZ renewal candidate window. */
export function isRenewalCandidate(
  expiryDate: string | null,
  timezone: string,
  now: Date = new Date(),
  windowDays: number = MEMBERSHIP_LIMITS.RENEWAL_WINDOW_DAYS,
): boolean {
  if (!expiryDate) return false;
  const today = formatDateInTimezone(now, timezone);
  const cutoff = addCalendarDays(today, windowDays);
  return expiryDate <= cutoff;
}

/** Normalizes DB jsonb features column safely into a string array. */
export function parsePlanFeatures(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string');
}

/** Checks PostgreSQL unique constraint violation error code `23505`. */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: unknown; driverError?: { code?: unknown } };
  return candidate.code === '23505' || candidate.driverError?.code === '23505';
}
