// RESPONSIBILITY: Centralizes cache config, limits, error codes, and safe messages for finance-revenue-report.
// FLOW: DTOs/Domain/Repos/Service/Controller -> shared module constants.

export const REV_REPORT_CACHE_CONFIG = {
  NAMESPACE: 'admin_revenue_report',
  TTL_SECONDS: 45,
} as const;

export const REV_REPORT_DEFAULTS = {
  MAX_RANGE_DAYS: 366,
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
} as const;

export const REV_REPORT_ERROR_CODES = {
  UNAUTHENTICATED: 'REV_REPORT.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'REV_REPORT.RANGE.INVALID',
  BRANCH_NOT_FOUND: 'REV_REPORT.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'REV_REPORT.QUERY.FAILED',
} as const;

export const REV_REPORT_MESSAGES = {
  REPORT_OK: 'Revenue report fetched successfully.',
  BRANCHES_OK: 'Revenue report branch references fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access revenue report.',
  ERR_INVALID_RANGE: 'Valid from and to dates (YYYY-MM-DD, max 366 days, from <= to) are required.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load revenue report at this time.',
} as const;
