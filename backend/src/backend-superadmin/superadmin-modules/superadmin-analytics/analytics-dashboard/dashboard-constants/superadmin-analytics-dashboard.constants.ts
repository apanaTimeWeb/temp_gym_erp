// RESPONSIBILITY: Local constants, date range enum values, error codes, and response messages for analytics-dashboard (Rules 5, 0A.2 #7, 64, 107).
// FLOW: DTO/Repository/Service/Exceptions -> local constants -> zero sibling imports.

/** Supported time-range presets matching frontend SUPERADMIN_ANALYTICS_DATE_RANGES 1:1. */
export const ANALYTICS_TIME_RANGES = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;
export type AnalyticsTimeRange = (typeof ANALYTICS_TIME_RANGES)[number];

/** Maximum trailing months generated for unbounded `yearly` series preventing memory exhaustion. */
export const ANALYTICS_MAX_SERIES_MONTHS = 60;

/** Default platform currency fallback when zero active subscriptions exist. */
export const ANALYTICS_DEFAULT_CURRENCY = 'INR';

/** Machine-readable error codes for analytics-dashboard (Rule 64). */
export const SUPERADMIN_ANALYTICS_ERROR_CODES = {
  UNAUTHENTICATED: 'AUTH.TOKEN.MISSING',
  INVALID_DATE_RANGE: 'SUPERADMIN.ANALYTICS.INVALID_DATE_RANGE',
} as const;

/** Translation keys backed by dashboard-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_ANALYTICS_I18N_KEYS = {
  LOADED: 'messages.analytics_dashboard.loaded',
  UNAUTHENTICATED: 'errors.analytics_dashboard.unauthenticated',
  INVALID_DATE_RANGE: 'errors.analytics_dashboard.invalidDateRange',
} as const;

/** Canonical success message matching frontend contract. */
export const SUPERADMIN_ANALYTICS_MESSAGES = {
  LOADED: 'Analytics metrics loaded',
} as const;
