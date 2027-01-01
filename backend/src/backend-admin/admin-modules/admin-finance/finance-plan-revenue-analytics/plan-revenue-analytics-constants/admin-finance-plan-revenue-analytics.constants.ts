// RESPONSIBILITY: Centralizes cache config, period/sort enums, error codes, and safe messages for finance-plan-revenue-analytics.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const PLAN_REVENUE_PERIODS = ['THIS_MONTH', 'LAST_MONTH', 'THIS_QUARTER', 'THIS_YEAR'] as const;
export type PlanRevenuePeriod = (typeof PLAN_REVENUE_PERIODS)[number];

export const PLAN_REVENUE_SORT_KEYS = [
  'planName',
  'tier',
  'totalRevenue',
  'activeSubscriptions',
  'newSignups',
  'renewalRate',
] as const;
export type PlanRevenueSortKey = (typeof PLAN_REVENUE_SORT_KEYS)[number];

export const PLAN_REVENUE_SORT_DIRS = ['asc', 'desc'] as const;
export type PlanRevenueSortDir = (typeof PLAN_REVENUE_SORT_DIRS)[number];

export const PLAN_REVENUE_CACHE_CONFIG = {
  NAMESPACE: 'admin_plan_revenue',
  TTL_SECONDS: 45,
} as const;

export const PLAN_REVENUE_DEFAULTS = {
  TIMEZONE: 'Asia/Kolkata',
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

export const PLAN_REVENUE_ERROR_CODES = {
  UNAUTHENTICATED: 'PLAN_REVENUE.AUTH.UNAUTHENTICATED',
  QUERY_FAILED: 'PLAN_REVENUE.QUERY.FAILED',
} as const;

export const PLAN_REVENUE_MESSAGES = {
  LIST_OK: 'Plan revenue analytics fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access plan revenue analytics.',
  ERR_QUERY_FAILED: 'Unable to load plan revenue analytics at this time.',
} as const;
