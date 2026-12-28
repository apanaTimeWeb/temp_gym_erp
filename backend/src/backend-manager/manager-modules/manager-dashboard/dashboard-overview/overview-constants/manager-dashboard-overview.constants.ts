// RESPONSIBILITY: Defines range presets, limits, cache config, settled status lists, error codes, and safe messages for dashboard-overview (Rules 5, 95, 118).
// FLOW: overview DTOs, domain, repos, services, and exceptions -> single source of module constants.

export const DASHBOARD_OVERVIEW_RANGE_VALUES = [
  'this_month',
  'last_month',
  'last_3_months',
  'this_year',
  'custom',
] as const;

export const DASHBOARD_OVERVIEW_LIMITS = {
  DEFAULT_RECENT_PAGE: 1,
  DEFAULT_RECENT_LIMIT: 5,
  MAX_RECENT_LIMIT: 50,
  MAX_SEARCH_LENGTH: 100,
  EXPIRING_WINDOW_DAYS: 30,
  RECENT_PAYMENTS_LIMIT: 10,
  PENDING_LIST_LIMIT: 10,
  EXPIRING_LIST_LIMIT: 10,
  CHART_MONTHS_WINDOW: 6,
} as const;

/** Canonical settled payment and refund statuses enforced consistently across KPIs & charts (Rule 118). */
export const DASHBOARD_SETTLED_PAYMENT_STATUSES = ['PAID', 'COMPLETED', 'SETTLED'] as const;
export const DASHBOARD_SETTLED_REFUND_STATUSES = ['PROCESSED', 'DISBURSED'] as const;

/** Redis cache namespace and TTL settings. */
export const DASHBOARD_OVERVIEW_CACHE_CONFIG = {
  NAMESPACE: 'manager-dashboard-overview',
  TTL_SECONDS: 45,
} as const;

export const DASHBOARD_OVERVIEW_DEFAULTS = {
  TIMEZONE: 'Asia/Kolkata',
  UNSPECIFIED_PLAN: 'UNSPECIFIED',
  UNSPECIFIED_MEMBER: 'UNSPECIFIED',
} as const;

export const DASHBOARD_OVERVIEW_ERROR_CODES = {
  UNAUTHENTICATED: 'DASHBOARD.OVERVIEW.UNAUTHENTICATED',
  INVALID_DATE_RANGE: 'DASHBOARD.OVERVIEW.INVALID_DATE_RANGE',
  QUERY_FAILED: 'DASHBOARD.OVERVIEW.QUERY_FAILED',
} as const;

export const DASHBOARD_OVERVIEW_MESSAGES = {
  FETCHED: 'Dashboard overview fetched successfully.',
} as const;
