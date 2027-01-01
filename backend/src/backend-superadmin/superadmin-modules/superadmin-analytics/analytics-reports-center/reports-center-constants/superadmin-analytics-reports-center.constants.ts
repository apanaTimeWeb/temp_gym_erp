// RESPONSIBILITY: Local constants, date presets, currency fallback, error codes, and messages for analytics-reports-center (Rules 5, 0A.2 #7, 64, 107).
// FLOW: DTO/Repository/Service/Exceptions -> local constants -> zero sibling imports.

/** Supported date presets matching frontend SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS 1:1. */
export const REPORT_DATE_PRESETS = [
  'THIS_MONTH',
  'LAST_MONTH',
  'LAST_3_MONTHS',
  'LAST_6_MONTHS',
  'THIS_YEAR',
  'CUSTOM',
] as const;
export type ReportDatePreset = (typeof REPORT_DATE_PRESETS)[number];

/** Maximum contiguous UTC months generated in a single revenue report query to prevent resource exhaustion. */
export const REPORTS_MAX_SERIES_MONTHS = 60;

/** Default reporting currency when no active subscriptions exist (prevents mixing multi-currency sums). */
export const REPORTS_DEFAULT_CURRENCY = 'INR';

/** Machine-readable error codes for analytics-reports-center (Rule 64). */
export const SUPERADMIN_REPORTS_CENTER_ERROR_CODES = {
  UNAUTHENTICATED: 'AUTH.TOKEN.MISSING',
  INVALID_DATE_RANGE: 'SUPERADMIN.REPORTS_CENTER.INVALID_DATE_RANGE',
} as const;

/** Translation keys backed by reports-center-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_REPORTS_CENTER_I18N_KEYS = {
  LOADED: 'messages.analytics_reports_center.loaded',
  UNAUTHENTICATED: 'errors.analytics_reports_center.unauthenticated',
  INVALID_DATE_RANGE: 'errors.analytics_reports_center.invalidDateRange',
} as const;

/** Canonical success message matching frontend contract. */
export const SUPERADMIN_REPORTS_CENTER_MESSAGES = {
  LOADED: 'Revenue report loaded',
} as const;
