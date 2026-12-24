// RESPONSIBILITY: Centralizes cache config, limits, error codes, and safe messages for sales-store-sales.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const SALES_STORE_CACHE = {
  NAMESPACE: 'admin_sales_store_sales',
  TTL_SECONDS: 45,
} as const;

export const SALES_STORE_RANGES = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

export const SALES_STORE_DEFAULTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_PAGE: 100_000,
  MAX_LIMIT: 100,
  LOW_STOCK_THRESHOLD: 10,
  DEFAULT_RANGE: 'this_month',
  MAX_RANGE_DAYS: 366,
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
  ALL_BRANCHES_TOKEN: 'all',
  MAX_SEARCH_LEN: 120,
} as const;

export const SALES_STORE_ERROR_CODES = {
  UNAUTHENTICATED: 'SALES_STORE.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'SALES_STORE.RANGE.INVALID',
  BRANCH_NOT_FOUND: 'SALES_STORE.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'SALES_STORE.QUERY.FAILED',
} as const;

export const SALES_STORE_MESSAGES = {
  ORDERS_OK: 'Store orders fetched successfully.',
  SUMMARY_OK: 'Store summary fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access store sales.',
  ERR_INVALID_RANGE: 'Valid date range (YYYY-MM-DD, startDate <= endDate, max 366 days) is required.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load store sales at this time.',
} as const;
