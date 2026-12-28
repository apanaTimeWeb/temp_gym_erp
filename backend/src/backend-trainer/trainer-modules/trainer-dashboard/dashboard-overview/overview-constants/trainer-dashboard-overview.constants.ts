// RESPONSIBILITY: Owns local constants, enums, and message keys for dashboard-overview (Rules 0H, 95).
// FLOW: Imported locally by dashboard-overview controller, service, repository, DTOs, mappers, and tests.

export const TRAINER_DASHBOARD_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const TRAINER_DASHBOARD_RANGE_VALUES = [
  'today',
  'yesterday',
  'last_7_days',
  'last_30_days',
  'this_month',
  'last_month',
  'custom',
] as const;
export type TrainerDashboardRangeValue = (typeof TRAINER_DASHBOARD_RANGE_VALUES)[number];

export const TRAINER_DASHBOARD_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_DASHBOARD.AUTH.UNAUTHENTICATED',
  STAFF_MISSING: 'TRAINER_DASHBOARD.STAFF.NOT_FOUND',
  INVALID_DATE_RANGE: 'TRAINER_DASHBOARD.DATE_RANGE.INVALID',
} as const;

export const TRAINER_DASHBOARD_MESSAGES = {
  STATS_FETCHED: 'Dashboard data fetched successfully',
} as const;
