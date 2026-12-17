// RESPONSIBILITY: Static UI option sets and visual status mappings for Tenant Health reports.

export const GRADE_STYLES: Record<string, string> = {
  A: 'bg-success-bg text-success-text border border-border',
  B: 'bg-primary-subtle text-primary-text border border-border',
  C: 'bg-warning-bg text-warning-text border border-border',
  D: 'bg-danger-bg text-danger-text border border-border',
  F: 'bg-danger-bg text-danger-text border border-border font-bold',
};

export const PAYMENT_HEALTH_STYLES: Record<string, string> = {
  GOOD: 'text-success-text',
  AT_RISK: 'text-warning-text',
  OVERDUE: 'text-danger-text',
};

/** Threshold above which support ticket count renders in danger emphasis. */
export const TICKET_DANGER_THRESHOLD = 10;

/** Threshold above which support ticket count renders in warning emphasis. */
export const TICKET_WARNING_THRESHOLD = 5;

export const SCORE_EXCELLENT_THRESHOLD = 80;
export const SCORE_GOOD_THRESHOLD = 60;
export const SCORE_WARNING_THRESHOLD = 40;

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
