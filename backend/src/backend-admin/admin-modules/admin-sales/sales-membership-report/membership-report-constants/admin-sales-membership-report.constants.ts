// RESPONSIBILITY: Centralizes cache config, range enums, limits, error codes, and safe messages for sales-membership-report.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const SALES_MEM_REPORT_CACHE = {
  NAMESPACE: 'admin_sales_membership_report',
  TTL_SECONDS: 45,
} as const;

export const SALES_MEM_REPORT_RANGES = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

export const SALES_MEM_REPORT_DEFAULTS = {
  DEFAULT_RANGE: 'this_month',
  MAX_RANGE_DAYS: 366,
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
  ALL_BRANCHES_TOKEN: 'all',
  MAX_SEARCH_LEN: 120,
} as const;

export const SALES_MEM_REPORT_ERROR_CODES = {
  UNAUTHENTICATED: 'SALES_MEM_REPORT.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'SALES_MEM_REPORT.RANGE.INVALID',
  BRANCH_NOT_FOUND: 'SALES_MEM_REPORT.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'SALES_MEM_REPORT.QUERY.FAILED',
} as const;

export const SALES_MEM_REPORT_MESSAGES = {
  REPORT_OK: 'Membership report fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access membership report.',
  ERR_INVALID_RANGE: 'Valid date range (YYYY-MM-DD, startDate <= endDate, max 366 days) is required.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load membership report at this time.',
} as const;
