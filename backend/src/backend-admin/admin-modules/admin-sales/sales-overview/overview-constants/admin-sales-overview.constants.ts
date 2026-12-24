// RESPONSIBILITY: Centralizes canonical SCREAMING_SNAKE_CASE date presets, limits, cache config, error codes, and safe messages for sales-overview (Rules 44, 95, 106, 109, 118).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

/** Canonical sales overview date preset enum (Rule 95). */
export enum SalesOverviewDateRange {
  THIS_MONTH = 'THIS_MONTH',
  LAST_MONTH = 'LAST_MONTH',
  LAST_3_MONTHS = 'LAST_3_MONTHS',
  LAST_6_MONTHS = 'LAST_6_MONTHS',
  THIS_YEAR = 'THIS_YEAR',
  MONTHLY = 'MONTHLY',
  YEARLY = 'YEARLY',
  CUSTOM = 'CUSTOM',
}

export const SETTLED_PAYMENT_STATUSES = ['PAID', 'COMPLETED', 'SETTLED'] as const;

export const SALES_OVERVIEW_LIMITS = {
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  DEFAULT_CURRENCY: 'INR',
  DEFAULT_RANGE: SalesOverviewDateRange.THIS_MONTH,
  MAX_CUSTOM_RANGE_DAYS: 366,
  DAILY_BUCKET_MAX_DAYS: 92,
  UNATTRIBUTED_LABEL: 'Direct / Unattributed',
  UNATTRIBUTED_CODE: 'DIRECT_UNATTRIBUTED',
} as const;

export const SALES_OVERVIEW_CACHE_CONFIG = {
  NAMESPACE: 'admin-sales-overview',
  TTL_SECONDS: 60,
} as const;

export const SALES_OVERVIEW_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
  ISO_CURRENCY: /^[A-Z]{3}$/,
} as const;

export const SALES_OVERVIEW_ERROR_CODES = {
  UNAUTHENTICATED: 'SALES_OVERVIEW.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'SALES_OVERVIEW.ID.INVALID',
  INVALID_RANGE: 'SALES_OVERVIEW.RANGE.INVALID',
  INVALID_CURRENCY: 'SALES_OVERVIEW.CURRENCY.INVALID',
  BRANCH_NOT_FOUND: 'SALES_OVERVIEW.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'SALES_OVERVIEW.QUERY.FAILED',
} as const;

export const SALES_OVERVIEW_MESSAGES = {
  OVERVIEW_FETCHED: 'Sales overview fetched successfully.',
  REFERRALS_FETCHED: 'Sales referral sources fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access sales overview.',
  ERR_INVALID_ID: 'Branch identifier must be a valid UUID.',
  ERR_INVALID_RANGE: 'Date range preset or custom start/end dates are invalid or exceed 366 days.',
  ERR_INVALID_CURRENCY: 'Currency must be an uppercase 3-letter ISO-4217 code.',
  ERR_BRANCH_NOT_FOUND: 'Requested branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to fetch sales overview analytics at this time.',
} as const;
