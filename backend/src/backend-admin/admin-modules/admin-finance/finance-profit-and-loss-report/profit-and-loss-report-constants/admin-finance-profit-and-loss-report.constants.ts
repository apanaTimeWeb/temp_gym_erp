// RESPONSIBILITY: Centralizes cache config, limits, error codes, and safe messages for finance-profit-and-loss-report.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const PNL_REPORT_CACHE_CONFIG = {
  NAMESPACE: 'admin_pnl_report',
  TTL_SECONDS: 45,
} as const;

export const PNL_REPORT_DEFAULTS = {
  MAX_RANGE_DAYS: 366,
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
} as const;

export const PNL_REPORT_ERROR_CODES = {
  UNAUTHENTICATED: 'PNL_REPORT.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'PNL_REPORT.RANGE.INVALID',
  BRANCH_NOT_FOUND: 'PNL_REPORT.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'PNL_REPORT.QUERY.FAILED',
} as const;

export const PNL_REPORT_MESSAGES = {
  REPORT_OK: 'Profit and loss report fetched successfully.',
  BRANCHES_OK: 'Profit and loss report branch references fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access profit and loss report.',
  ERR_INVALID_RANGE: 'Valid from and to dates (YYYY-MM-DD, max 366 days, from <= to) are required.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load profit and loss report at this time.',
} as const;
