// RESPONSIBILITY: Centralizes cache config, limits, error codes, and safe messages for sales-membership-growth-report.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const MEM_GROWTH_CACHE_CONFIG = {
  NAMESPACE: 'admin_sales_membership_growth_report',
  TTL_SECONDS: 45,
} as const;

export const MEM_GROWTH_DEFAULTS = {
  MAX_RANGE_DAYS: 366,
  TIMEZONE: 'Asia/Kolkata',
  ALL_BRANCHES_TOKEN: 'all',
} as const;

export const MEM_GROWTH_ERROR_CODES = {
  UNAUTHENTICATED: 'MEM_GROWTH_REPORT.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'MEM_GROWTH_REPORT.RANGE.INVALID',
  BRANCH_NOT_FOUND: 'MEM_GROWTH_REPORT.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'MEM_GROWTH_REPORT.QUERY.FAILED',
} as const;

export const MEM_GROWTH_MESSAGES = {
  REPORT_OK: 'Membership growth report fetched successfully.',
  BRANCHES_OK: 'Membership growth branch references fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access membership growth report.',
  ERR_INVALID_RANGE: 'Valid from and to dates (YYYY-MM-DD, max 366 days, from <= to) are required.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load membership growth report at this time.',
} as const;
