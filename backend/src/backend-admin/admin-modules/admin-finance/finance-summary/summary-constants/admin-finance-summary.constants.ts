// RESPONSIBILITY: Centralizes cache config, presets, limits, error codes, and safe messages for finance-summary.
// FLOW: DTOs/Domain/Repos/Service/Controller -> shared module constants.

export const FIN_SUMMARY_CACHE_CONFIG = {
  NAMESPACE: 'admin_finance_summary',
  TTL_SECONDS: 45,
} as const;

export const FIN_SUMMARY_RANGES = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

export const FIN_SUMMARY_PAYMENT_METHODS = [
  'CASH',
  'UPI',
  'CARD',
  'BANK_TRANSFER',
  'CHEQUE',
  'ONLINE_GATEWAY',
] as const;

export const FIN_SUMMARY_DEFAULTS = {
  DEFAULT_RANGE: 'this_month',
  MAX_CUSTOM_RANGE_DAYS: 366,
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
  ALL_BRANCHES_TOKEN: 'all',
} as const;

export const FIN_SUMMARY_ERROR_CODES = {
  UNAUTHENTICATED: 'FIN_SUMMARY.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'FIN_SUMMARY.RANGE.INVALID',
  BRANCH_NOT_FOUND: 'FIN_SUMMARY.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'FIN_SUMMARY.QUERY.FAILED',
} as const;

export const FIN_SUMMARY_MESSAGES = {
  SUMMARY_OK: 'Finance summary fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access finance summary.',
  ERR_INVALID_RANGE: 'Valid date range (startDate <= endDate, max 366 days for custom range) is required.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load finance summary at this time.',
} as const;
