// RESPONSIBILITY: Centralizes constants, error codes, presets, weights, and query ceilings for dashboard-overview (Rules 64, 94).
// FLOW: DTOs, Domain, Repositories, Services -> constants -> strict parity with FE url_config and schema.

/** Machine-readable 3-part DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const SUPERADMIN_DASHBOARD_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'DASHBOARD.AUTH.UNAUTHENTICATED',
  INVALID_DATE_RANGE: 'DASHBOARD.DATE_RANGE.INVALID',
} as const);

/** Supported dashboard time-range presets matching FE SUPERADMIN_DASHBOARD_TIME_RANGES 1:1. */
export const DASHBOARD_TIME_RANGES = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

/** Literal union of supported dashboard time-range presets. */
export type DashboardTimeRange = (typeof DASHBOARD_TIME_RANGES)[number];

/** Bounded query ceilings and fallback currency (Rule 94, 122). */
export const DASHBOARD_LIMITS = Object.freeze({
  DEFAULT_CURRENCY: 'INR',
  MAX_SERIES_MONTHS: 60,
  RECENT_ONBOARDS_LIMIT: 6,
  TRIALS_EXPIRING_DAYS: 7,
} as const);

/** Transparent composite health-score weights summing to 100 (documented in backend feature doc). */
export const DASHBOARD_HEALTH_WEIGHTS = Object.freeze({
  ACTIVE_RATIO_MAX: 40,
  NON_SUSPENDED_MAX: 25,
  INVOICE_STANDING_MAX: 25,
  NON_CANCELLED_MAX: 10,
} as const);
