// RESPONSIBILITY: Centralizes cache config, date ranges, thresholds, error codes, and safe messages for dashboard-overview.
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

export const DASHBOARD_RANGES = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export const DASHBOARD_CACHE_CONFIG = {
  NAMESPACE: 'admin_dashboard_overview',
  TTL_SECONDS: 45,
} as const;

export const DASHBOARD_LIMITS = {
  MAX_CUSTOM_RANGE_DAYS: 366,
  LOW_STOCK_THRESHOLD: 5,
  EXPIRING_WINDOW_DAYS: 30,
  EXPIRING_SOON_DAYS: 7,
  DEFAULT_LIST_LIMIT: 10,
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  DEFAULT_CURRENCY: 'INR',
} as const;

export const DASHBOARD_ERROR_CODES = {
  UNAUTHENTICATED: 'DASHBOARD.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'DASHBOARD.RANGE.INVALID',
  BRANCH_NOT_FOUND: 'DASHBOARD.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'DASHBOARD.QUERY.FAILED',
} as const;

export const DASHBOARD_MESSAGES = {
  STATS_OK: 'Dashboard statistics fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access dashboard overview.',
  ERR_INVALID_RANGE: 'Valid startDate and endDate (YYYY-MM-DD, max 366 days, startDate <= endDate) are required.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load dashboard statistics at this time.',
} as const;
