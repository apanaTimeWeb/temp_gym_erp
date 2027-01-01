// RESPONSIBILITY: Pure domain helpers for coupon dates, timezone windows, discount validation, branch scope, and effective expiry (zero ORM deps).
// FLOW: Services/Mappers -> pure helpers -> deterministic validated outputs.

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  COUPONS_LIMITS,
  COUPONS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';
import {
  CouponsInvalidBranchScopeException,
  CouponsInvalidCodeException,
  CouponsInvalidCurrencyException,
  CouponsInvalidDateRangeException,
  CouponsInvalidDescriptionException,
  CouponsInvalidDiscountException,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-exceptions/admin-billing-coupons-management.exceptions';
import {
  CouponDiscountType,
  CouponStatus,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon.entity';

import type { CouponDateBounds } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';

/** Validates strict civil ISO calendar date (`YYYY-MM-DD`) rejecting Feb-30 rollover. */
export function parseCivilDate(value: string): string {
  const trimmed = value.trim();
  const match = COUPONS_PATTERNS.CIVIL_DATE.exec(trimmed);
  if (!match) throw new CouponsInvalidDateRangeException();
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    throw new CouponsInvalidDateRangeException();
  }
  return trimmed;
}

/** Validates coupon validity range ensuring `validFrom <= validUntil`. */
export function assertValidDateRange(from: string, until: string): { validFrom: string; validUntil: string } {
  const validFrom = parseCivilDate(from);
  const validUntil = parseCivilDate(until);
  if (validFrom > validUntil) throw new CouponsInvalidDateRangeException();
  return { validFrom, validUntil };
}

/** Computes tenant-timezone civil date window (`today`, `weekStart`, `monthStart`). */
export function computeCouponDateBounds(now: Date, rawTimezone: string | null | undefined): CouponDateBounds {
  const tz = rawTimezone && isValidIanaTimezone(rawTimezone) ? rawTimezone : COUPONS_LIMITS.DEFAULT_TIMEZONE;
  const today = formatDateInTimezone(now, tz);
  const d = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, Number(today.slice(8, 10)) - 6));
  return { today, weekStart: d.toISOString().slice(0, 10), monthStart: `${today.slice(0, 7)}-01` };
}

/** Validates `assignedGyms`: either exclusive `["all"]` or 1..50 unique branch UUIDs without `"all"`. */
export function normalizeAssignedBranches(raw: readonly string[]): string[] {
  const unique = Array.from(new Set(raw.map((v) => v.trim()).filter((v) => v.length > 0)));
  if (unique.length === 0 || unique.length > COUPONS_LIMITS.MAX_ASSIGNED_BRANCHES) {
    throw new CouponsInvalidBranchScopeException();
  }
  if (unique.includes(COUPONS_LIMITS.ALL_SENTINEL)) {
    if (unique.length !== 1) throw new CouponsInvalidBranchScopeException();
    return [COUPONS_LIMITS.ALL_SENTINEL];
  }
  if (!unique.every((id) => COUPONS_PATTERNS.UUID.test(id))) {
    throw new CouponsInvalidBranchScopeException();
  }
  return unique;
}

/** Validates discount type/value split into strict integer minor units vs integer percent (Rule 109). */
export function splitCouponDiscount(
  type: CouponDiscountType,
  value: number,
): { discountValueMinor: number; discountPercent: number } {
  if (!Number.isInteger(value) || value <= 0) throw new CouponsInvalidDiscountException();
  if (type === CouponDiscountType.PERCENT) {
    if (value > 100) throw new CouponsInvalidDiscountException();
    return { discountValueMinor: 0, discountPercent: value };
  }
  if (value > COUPONS_LIMITS.MAX_AMOUNT_MINOR) throw new CouponsInvalidDiscountException();
  return { discountValueMinor: value, discountPercent: 0 };
}

const VALID_ISO_CURRENCIES: ReadonlySet<string> = new Set(
  typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('currency').map((c) => c.toUpperCase())
    : ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'AUD', 'CAD'],
);

/** Validates ISO-4217 uppercase 3-letter currency code against authoritative currency registry (Rule 109). */
export function assertIsoCurrency(raw: string): string {
  const upper = raw.trim().toUpperCase();
  if (!COUPONS_PATTERNS.ISO_4217.test(upper) || !VALID_ISO_CURRENCIES.has(upper)) {
    throw new CouponsInvalidCurrencyException();
  }
  return upper;
}

/** Resolves effective coupon lifecycle status against tenant business date (Rule 71). */
export function resolveEffectiveStatus(stored: CouponStatus, validUntil: string, today: string): CouponStatus {
  if (stored === CouponStatus.EXPIRED || validUntil < today) return CouponStatus.EXPIRED;
  return stored;
}

/** Formats Date or SQL date string to `YYYY-MM-DD` without UTC day-shift on local-midnight pg Dates. */
export function formatCivilDate(value: Date | string | null | undefined): string {
  if (!value) return '';
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return value.length >= 10 ? value.slice(0, 10) : value;
}

/** Sanitizes coupon code and rejects HTML-only/short values under MIN_CODE_LENGTH. */
export function sanitizeAndAssertCouponCode(raw: string): string {
  const cleaned = sanitizePlainText(raw).trim().toUpperCase();
  if (cleaned.length < COUPONS_LIMITS.MIN_CODE_LENGTH) throw new CouponsInvalidCodeException();
  return cleaned;
}

/** Sanitizes coupon description and rejects HTML-only/short values under MIN_DESCRIPTION_LENGTH. */
export function sanitizeAndAssertCouponDescription(raw: string): string {
  const cleaned = sanitizePlainText(raw).trim();
  if (cleaned.length < COUPONS_LIMITS.MIN_DESCRIPTION_LENGTH) throw new CouponsInvalidDescriptionException();
  return cleaned;
}

/** Detects PostgreSQL unique constraint violation (`23505`). */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}
