/** Static UI filter option constants strictly for analytics_reports_cancellations. */
export const SUPERADMIN_REPORT_FILTER_ALL = 'ALL' as const;

export const SUPERADMIN_REPORT_PLAN_OPTIONS = [
  { value: 'ALL', labelKey: 'ui.plan_all' },
  { value: 'ENTERPRISE', labelKey: 'ui.plan_enterprise' },
  { value: 'PRO', labelKey: 'ui.plan_pro' },
  { value: 'STARTER', labelKey: 'ui.plan_starter' },
  { value: 'BASIC', labelKey: 'ui.plan_basic' },
] as const;

export const SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS = [
  { value: 'THIS_MONTH', labelKey: 'ui.date_preset_this_month' },
  { value: 'LAST_MONTH', labelKey: 'ui.date_preset_last_month' },
  { value: 'LAST_3_MONTHS', labelKey: 'ui.date_preset_last_3_months' },
  { value: 'LAST_6_MONTHS', labelKey: 'ui.date_preset_last_6_months' },
  { value: 'THIS_YEAR', labelKey: 'ui.date_preset_this_year' },
  { value: 'CUSTOM', labelKey: 'ui.date_preset_custom' },
] as const;
