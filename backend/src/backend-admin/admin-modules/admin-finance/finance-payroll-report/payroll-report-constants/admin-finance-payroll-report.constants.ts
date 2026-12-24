// RESPONSIBILITY: Centralizes cache config, limits, error codes, and safe messages for finance-payroll-report.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const PAYROLL_REPORT_CACHE_CONFIG = {
  NAMESPACE: 'admin_payroll_report',
  TTL_SECONDS: 45,
} as const;

export const PAYROLL_REPORT_DEFAULTS = {
  MAX_RANGE_DAYS: 366,
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
} as const;

export const PAYROLL_REPORT_ERROR_CODES = {
  UNAUTHENTICATED: 'PAYROLL_REPORT.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'PAYROLL_REPORT.RANGE.INVALID',
  BRANCH_NOT_FOUND: 'PAYROLL_REPORT.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'PAYROLL_REPORT.QUERY.FAILED',
} as const;

export const PAYROLL_REPORT_MESSAGES = {
  REPORT_OK: 'Payroll report fetched successfully.',
  BRANCHES_OK: 'Payroll report branch references fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access payroll report.',
  ERR_INVALID_RANGE: 'Valid from and to dates (YYYY-MM-DD, max 366 days, from <= to) are required.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load payroll report at this time.',
} as const;
