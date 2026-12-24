// RESPONSIBILITY: Centralizes cache config, limits, error codes, and safe messages for sales-pending-payments.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const SALES_PENDING_CACHE = {
  NAMESPACE: 'admin_sales_pending_payments',
  TTL_SECONDS: 45,
} as const;

export const SALES_PENDING_RANGES = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

export const SALES_PENDING_DEFAULTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_PAGE: 100_000,
  MAX_LIMIT: 100,
  DEFAULT_RANGE: 'this_month',
  MAX_RANGE_DAYS: 366,
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
  ALL_BRANCHES_TOKEN: 'all',
  MAX_SEARCH_LEN: 120,
} as const;

export const SALES_PENDING_ERROR_CODES = {
  UNAUTHENTICATED: 'SALES_PENDING.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'SALES_PENDING.RANGE.INVALID',
  BRANCH_NOT_FOUND: 'SALES_PENDING.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'SALES_PENDING.QUERY.FAILED',
} as const;

export const SALES_PENDING_MESSAGES = {
  LIST_OK: 'Pending payments fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access pending payments.',
  ERR_INVALID_RANGE: 'Valid date range (YYYY-MM-DD, startDate <= endDate, max 366 days) is required.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load pending payments at this time.',
} as const;
