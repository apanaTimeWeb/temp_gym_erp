// RESPONSIBILITY: Pure framework-free domain calculations for membership-lifecycle (Rules 71, 89, 109).
// FLOW: Repositories/Services -> pure domain rules (zero TypeORM/NestJS imports).

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import { MEMBERSHIP_LIMITS } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';

import type { RawMembershipPlanRow } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';

/** Adds calendar days to a YYYY-MM-DD date string without local timezone drift. */
export function addCalendarDays(isoDate: string, days: number): string {
  const [y = 1970, m = 1, d = 1] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + Math.max(1, Math.trunc(days)));
  return dt.toISOString().slice(0, 10);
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
