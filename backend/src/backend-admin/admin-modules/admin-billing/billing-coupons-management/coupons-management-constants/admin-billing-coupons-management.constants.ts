// RESPONSIBILITY: Centralizes limits, cache config, sort allowlist, events, and error codes for billing-coupons-management (Rules 44, 50, 70, 95, 106, 109).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

/** Canonical status query filter including ALL sentinel. */
export enum CouponStatusFilter {
  ALL = 'ALL',
  ACTIVE = 'ACTIVE',
  DISABLED = 'DISABLED',
  EXPIRED = 'EXPIRED',
}

/** Date range preset filter matching FE toolbar options (Rule 95 SCREAMING_SNAKE_CASE). */
export enum CouponDateRangeFilter {
  ALL_TIME = 'ALL_TIME',
  TODAY = 'TODAY',
  THIS_WEEK = 'THIS_WEEK',
  THIS_MONTH = 'THIS_MONTH',
  CUSTOM = 'CUSTOM',
}

/** Allowlisted sortable columns for coupons SQL queries (Rule 70 SQLi prevention). */
export const COUPON_SORT_COLUMN_MAP = {
  code: 'c."code"',
  validUntil: 'c."valid_until_date"',
  usedCount: 'c."used_count"',
  status: 'c."status"',
  createdAt: 'c."created_at"',
} as const;

export type CouponSortKey = keyof typeof COUPON_SORT_COLUMN_MAP;
export type CouponSortDirection = 'asc' | 'desc';

/** Query bounds, integer minor-unit ceilings, and domain defaults. */
export const COUPONS_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
  MAX_SEARCH_LENGTH: 120,
  MIN_CODE_LENGTH: 3,
  MAX_CODE_LENGTH: 40,
  MIN_DESCRIPTION_LENGTH: 5,
  MAX_DESCRIPTION_LENGTH: 300,
  MAX_AMOUNT_MINOR: 100_000_000,
  MAX_USAGE_LIMIT: 1_000_000,
  MAX_ASSIGNED_BRANCHES: 50,
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  DEFAULT_CURRENCY: 'INR',
  ALL_SENTINEL: 'all',
  ALL_GYMS_LABEL: 'All Gyms',
} as const;

/** Scoped Redis cache metadata (invalidated strictly onAfterCommit — Rule 106). */
export const COUPONS_CACHE_CONFIG = {
  NAMESPACE: 'admin-billing-coupons',
  LIST_PREFIX: 'list',
  KPI_PREFIX: 'kpis',
  TTL_SECONDS: 60,
} as const;

export const COUPONS_AUDIT_ENTITY = 'coupons';

/** Authoritative local event constants mirrored into EVENT_REGISTRY.ADMIN (Rule 50). */
export const COUPONS_EVENTS = {
  CREATED: 'BILLING.COUPON.CREATED',
  UPDATED: 'BILLING.COUPON.UPDATED',
  TOGGLED: 'BILLING.COUPON.TOGGLED',
  DELETED: 'BILLING.COUPON.DELETED',
} as const;

export const COUPONS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  CIVIL_DATE: /^(\d{4})-(\d{2})-(\d{2})$/,
  ISO_4217: /^[A-Z]{3}$/,
} as const;

/** Stable machine-readable error codes (never translated). */
export const COUPONS_ERROR_CODES = {
  UNAUTHENTICATED: 'COUPONS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'COUPONS.ID.INVALID',
  INVALID_DATE_RANGE: 'COUPONS.DATE.INVALID_RANGE',
  INVALID_DISCOUNT_VALUE: 'COUPONS.DISCOUNT.INVALID',
  INVALID_BRANCH_SCOPE: 'COUPONS.BRANCH_SCOPE.INVALID',
  INVALID_USAGE_LIMIT: 'COUPONS.USAGE_LIMIT.INVALID',
  INVALID_CURRENCY: 'COUPONS.CURRENCY.INVALID',
  INVALID_CODE: 'COUPONS.CODE.INVALID',
  INVALID_DESCRIPTION: 'COUPONS.DESCRIPTION.INVALID',
  NOT_FOUND: 'COUPONS.COUPON.NOT_FOUND',
  BRANCH_NOT_FOUND: 'COUPONS.BRANCH.NOT_FOUND',
  DUPLICATE_CODE: 'COUPONS.CODE.DUPLICATE',
  COUPON_EXPIRED: 'COUPONS.COUPON.EXPIRED',
  QUERY_FAILED: 'COUPONS.QUERY.FAILED',
  MUTATION_FAILED: 'COUPONS.MUTATION.FAILED',
} as const;

/** Public safe fallback messages (zero raw SQL/exception leakage). */
export const COUPONS_MESSAGES = {
  LIST_LOADED: 'Coupons loaded successfully.',
  KPIS_LOADED: 'Coupon KPIs loaded successfully.',
  BRANCH_REFS_LOADED: 'Branch references loaded successfully.',
  CREATED: 'Coupon created successfully.',
  UPDATED: 'Coupon updated successfully.',
  TOGGLED: 'Coupon status updated.',
  DELETED: 'Coupon deleted successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to manage coupons.',
  ERR_INVALID_ID: 'Coupon identifier must be a valid UUID.',
  ERR_INVALID_DATE_RANGE: 'Validity dates must be valid calendar dates with validFrom <= validUntil.',
  ERR_INVALID_DISCOUNT_VALUE: 'FLAT coupons require positive minor units; PERCENT coupons require integer 1..100.',
  ERR_INVALID_BRANCH_SCOPE: 'assignedGyms must be ["all"] or 1..50 unique branch UUIDs without "all".',
  ERR_INVALID_USAGE_LIMIT: 'usageLimit must be greater than or equal to current usedCount.',
  ERR_INVALID_CURRENCY: 'Currency must be a valid 3-letter uppercase ISO-4217 code.',
  ERR_INVALID_CODE: 'Coupon code must contain at least 3 valid characters.',
  ERR_INVALID_DESCRIPTION: 'Coupon description must contain at least 5 valid characters.',
  ERR_NOT_FOUND: 'Coupon was not found for this gym.',
  ERR_BRANCH_NOT_FOUND: 'One or more assigned branches were not found for this gym.',
  ERR_DUPLICATE_CODE: 'An active coupon with this code already exists in this gym.',
  ERR_COUPON_EXPIRED: 'Expired coupons cannot be edited or toggled.',
  ERR_QUERY_FAILED: 'Unable to load coupons at this time.',
  ERR_MUTATION_FAILED: 'Unable to save coupon changes at this time.',
} as const;
