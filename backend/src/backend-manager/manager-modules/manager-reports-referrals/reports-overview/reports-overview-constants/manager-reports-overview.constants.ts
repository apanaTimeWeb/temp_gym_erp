// RESPONSIBILITY: Central constants for manager reports-overview (Rules 95, 107, 109, 118).
// FLOW: DTOs, domain, repos, services, and controllers -> MANAGER_REPORTS_*.

/** Chart window & query defaults. */
export const MANAGER_REPORTS_LIMITS = {
  MONTHLY_SERIES_WINDOW: 6,
  ATTENDANCE_DAYS_WINDOW: 14,
  TRAINERS_LIMIT: 50,
} as const;

/** Rule 118 authoritative settled payment statuses. */
export const REPORTS_SETTLED_PAYMENT_STATUSES = ['PAID', 'COMPLETED', 'SETTLED'] as const;

/** Rule 118 authoritative processed refund statuses deducted from revenue. */
export const REPORTS_SETTLED_REFUND_STATUSES = ['PROCESSED', 'DISBURSED'] as const;

/** Supported reporting range presets matching FE URL config. */
export const REPORTS_RANGE_PRESETS = [
  'this_month',
  'last_month',
  'last_3_months',
  'last_6_months',
  'this_year',
  'monthly',
  'yearly',
  'custom',
] as const;

export type ReportsRangePreset = (typeof REPORTS_RANGE_PRESETS)[number];

/** Canonical error codes following DOMAIN.ENTITY.REASON convention (Rule 11). */
export const MANAGER_REPORTS_ERROR_CODES = {
  UNAUTHENTICATED: 'REPORTS.AUTH.UNAUTHENTICATED',
  INVALID_DATE_RANGE: 'REPORTS.SUMMARY.INVALID_DATE_RANGE',
  EXPORT_CONTRACT_CONFLICT: 'REPORTS.EXPORT.CONTRACT_CONFLICT',
  QUERY_FAILED: 'REPORTS.QUERY.FAILED',
} as const;

/** Allowed export data types & formats preserved from FE schema. */
export const REPORTS_EXPORT_DATA_TYPES = ['Members', 'Payments', 'Attendance', 'Staff', 'Full Report'] as const;
export const REPORTS_EXPORT_FORMATS = ['CSV', 'Excel (.xlsx)', 'PDF'] as const;
