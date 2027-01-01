// RESPONSIBILITY: Local constants, date presets, score weights, error codes, and messages for analytics-reports-health (Rules 5, 0A.2 #7, 64, 107).
// FLOW: DTO/Repository/Service/Mapper/Exceptions -> local constants -> zero sibling imports.

/** Supported date presets matching frontend SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS 1:1. */
export const HEALTH_DATE_PRESETS = [
  'THIS_MONTH',
  'LAST_MONTH',
  'LAST_3_MONTHS',
  'LAST_6_MONTHS',
  'THIS_YEAR',
  'CUSTOM',
] as const;
export type HealthDatePreset = (typeof HEALTH_DATE_PRESETS)[number];

/** Maximum rows returned by the unpaginated tenant health endpoint preventing memory exhaustion. */
export const HEALTH_MAX_ROWS = 500;

/** Payment standing enum matching frontend TenantHealthScoreSchema 1:1. */
export type TenantPaymentHealth = 'GOOD' | 'AT_RISK' | 'OVERDUE';

/** Grade enum matching frontend TenantHealthScoreSchema 1:1. */
export type TenantHealthGrade = 'A' | 'B' | 'C' | 'D' | 'F';

/** Transparent weighted scoring constants (sum = 100). */
export const HEALTH_SCORE_WEIGHTS = {
  PAYMENT_GOOD: 40,
  PAYMENT_AT_RISK: 20,
  PAYMENT_OVERDUE: 0,
  USAGE_MAX_RATIO: 0.25,
  TICKET_MAX_PTS: 20,
  TICKET_PENALTY_EACH: 2,
  MEMBER_MAX_PTS: 15,
  MEMBER_TARGET_COUNT: 100,
} as const;

/** Grade threshold cutoffs. */
export const HEALTH_GRADE_THRESHOLDS = {
  A: 90,
  B: 80,
  C: 65,
  D: 50,
} as const;

/** Machine-readable error codes for analytics-reports-health (Rule 64). */
export const SUPERADMIN_HEALTH_ERROR_CODES = {
  UNAUTHENTICATED: 'AUTH.TOKEN.MISSING',
  INVALID_DATE_RANGE: 'SUPERADMIN.REPORTS_HEALTH.INVALID_DATE_RANGE',
} as const;

/** Translation keys backed by reports-health-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_HEALTH_I18N_KEYS = {
  LOADED: 'messages.analytics_reports_health.loaded',
  UNAUTHENTICATED: 'errors.analytics_reports_health.unauthenticated',
  INVALID_DATE_RANGE: 'errors.analytics_reports_health.invalidDateRange',
} as const;

/** Canonical success message matching frontend contract. */
export const SUPERADMIN_HEALTH_MESSAGES = {
  LOADED: 'Tenant health report loaded',
} as const;
