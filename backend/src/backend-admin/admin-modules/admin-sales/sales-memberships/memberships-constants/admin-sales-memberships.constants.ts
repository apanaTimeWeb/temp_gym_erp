// RESPONSIBILITY: Centralizes cache config, filters, limits, error codes, and safe messages for sales-memberships.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const SALES_MEMBERSHIPS_CACHE = {
  NAMESPACE: 'admin_sales_memberships',
  TTL_SECONDS: 45,
} as const;

export const SALES_MEMBERSHIPS_RANGES = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

export const SALES_MEMBERSHIPS_FILTERS = ['all', 'active', 'expiring_soon', 'expired'] as const;

export const SALES_MEMBERSHIPS_DEFAULTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_PAGE: 100_000,
  MAX_LIMIT: 100,
  EXPIRING_WINDOW_DAYS: 30,
  DEFAULT_RANGE: 'this_month',
  MAX_RANGE_DAYS: 366,
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
  ALL_BRANCHES_TOKEN: 'all',
  MAX_SEARCH_LEN: 120,
} as const;

export const SALES_MEMBERSHIPS_ERROR_CODES = {
  UNAUTHENTICATED: 'SALES_MEMBERSHIPS.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'SALES_MEMBERSHIPS.RANGE.INVALID',
  BRANCH_NOT_FOUND: 'SALES_MEMBERSHIPS.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'SALES_MEMBERSHIPS.QUERY.FAILED',
} as const;

export const SALES_MEMBERSHIPS_MESSAGES = {
  LIST_OK: 'Sales memberships fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access sales memberships.',
  ERR_INVALID_RANGE: 'Valid date range (YYYY-MM-DD, startDate <= endDate, max 366 days) is required.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load sales memberships at this time.',
} as const;
