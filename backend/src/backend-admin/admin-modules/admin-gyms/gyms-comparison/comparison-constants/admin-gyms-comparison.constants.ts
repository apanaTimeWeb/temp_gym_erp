// RESPONSIBILITY: Centralizes cache config, range presets, error codes, and safe messages for gyms-comparison.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const GYMS_COMPARISON_CACHE_CONFIG = {
  NAMESPACE: 'admin_gyms_comparison',
  TTL_SECONDS: 45,
} as const;

export const GYMS_COMPARISON_RANGES = [
  'this_month',
  'last_month',
  'last_3_months',
  'this_year',
  'custom',
] as const;

export const GYMS_COMPARISON_DEFAULTS = {
  DEFAULT_RANGE: 'this_month',
  MAX_CUSTOM_RANGE_DAYS: 366,
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
} as const;

export const GYMS_COMPARISON_ERROR_CODES = {
  UNAUTHENTICATED: 'GYMS_COMPARISON.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'GYMS_COMPARISON.RANGE.INVALID',
  QUERY_FAILED: 'GYMS_COMPARISON.QUERY.FAILED',
} as const;

export const GYMS_COMPARISON_MESSAGES = {
  LIST_OK: 'Branch comparison metrics fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access branch comparison.',
  ERR_INVALID_RANGE: 'Valid date range (startDate <= endDate, max 366 days for custom range) is required.',
  ERR_QUERY_FAILED: 'Unable to load branch comparison metrics at this time.',
} as const;
