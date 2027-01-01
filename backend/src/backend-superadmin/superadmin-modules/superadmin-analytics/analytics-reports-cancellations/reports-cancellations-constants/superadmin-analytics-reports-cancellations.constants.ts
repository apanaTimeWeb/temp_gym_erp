// RESPONSIBILITY: Local constants, date presets, error codes, and messages for analytics-reports-cancellations (Rules 5, 0A.2 #7, 64, 107).
// FLOW: DTO/Repository/Service/Exceptions -> local constants -> zero sibling imports.

/** Supported date presets matching frontend SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS 1:1. */
export const CANCELLATION_DATE_PRESETS = [
  'THIS_MONTH',
  'LAST_MONTH',
  'LAST_3_MONTHS',
  'LAST_6_MONTHS',
  'THIS_YEAR',
  'CUSTOM',
] as const;
export type CancellationDatePreset = (typeof CANCELLATION_DATE_PRESETS)[number];

/** Maximum rows returned by the unpaginated cancellation report endpoint preventing memory exhaustion. */
export const CANCELLATIONS_MAX_ROWS = 500;

/** Machine-readable error codes for analytics-reports-cancellations (Rule 64). */
export const SUPERADMIN_CANCELLATIONS_ERROR_CODES = {
  UNAUTHENTICATED: 'AUTH.TOKEN.MISSING',
  INVALID_DATE_RANGE: 'SUPERADMIN.REPORTS_CANCELLATIONS.INVALID_DATE_RANGE',
} as const;

/** Translation keys backed by reports-cancellations-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_CANCELLATIONS_I18N_KEYS = {
  LOADED: 'messages.analytics_reports_cancellations.loaded',
  UNAUTHENTICATED: 'errors.analytics_reports_cancellations.unauthenticated',
  INVALID_DATE_RANGE: 'errors.analytics_reports_cancellations.invalidDateRange',
} as const;

/** Canonical success message matching frontend contract. */
export const SUPERADMIN_CANCELLATIONS_MESSAGES = {
  LOADED: 'Cancellation report loaded',
} as const;
