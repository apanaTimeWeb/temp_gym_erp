// RESPONSIBILITY: Static UI configuration options and non-server constants for Reports Center.

export const SUPERADMIN_REPORT_PLAN_OPTIONS = [
  { value: 'ALL', label: 'All Plans' },
  { value: 'ENTERPRISE', label: 'Enterprise' },
  { value: 'PRO', label: 'Pro' },
  { value: 'STARTER', label: 'Starter' },
  { value: 'BASIC', label: 'Basic' },
] as const;

export const SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS = [
  { value: 'THIS_MONTH', label: 'This Month' },
  { value: 'LAST_MONTH', label: 'Last Month' },
  { value: 'LAST_3_MONTHS', label: 'Last 3 Months' },
  { value: 'LAST_6_MONTHS', label: 'Last 6 Months' },
  { value: 'THIS_YEAR', label: 'This Year' },
  { value: 'CUSTOM', label: 'Custom Range' },
] as const;

export const SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES = Object.freeze({
  GOOD: 'GOOD',
  AT_RISK: 'AT_RISK',
  OVERDUE: 'OVERDUE',
} as const);

export const SUPERADMIN_REPORT_FILTER_ALL = 'ALL' as const;

export const SUPERADMIN_REPORTS_CENTER_TOAST_IDS = Object.freeze({
  EXPORT: 'superadmin-reports-export',
} as const);
