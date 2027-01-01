// RESPONSIBILITY: Centralizes cache config, period/sort enums, thresholds, error codes, and safe messages for hr-performance-analytics.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const HR_PERF_CACHE_CONFIG = {
  NAMESPACE: 'admin_hr_performance',
  TTL_SECONDS: 45,
} as const;

export const HR_PERF_PERIODS = ['THIS_MONTH', 'LAST_MONTH', 'THIS_QUARTER'] as const;

export const HR_PERF_SORT_KEYS = [
  'name',
  'role',
  'sessionsTaken',
  'membersAdded',
  'attendancePct',
  'rating',
] as const;

export const HR_PERF_SORT_DIRS = ['asc', 'desc'] as const;

export const HR_PERF_DEFAULTS = {
  DEFAULT_PERIOD: 'THIS_MONTH',
  DEFAULT_SORT_KEY: 'attendancePct',
  DEFAULT_SORT_DIR: 'desc',
  TIMEZONE: 'Asia/Kolkata',
  ALL_BRANCHES_TOKEN: 'all',
  EXCELLENT_ATTENDANCE_MIN: 85,
  AVERAGE_ATTENDANCE_MIN: 60,
} as const;

export const HR_PERF_ERROR_CODES = {
  UNAUTHENTICATED: 'HR_PERF.AUTH.UNAUTHENTICATED',
  BRANCH_NOT_FOUND: 'HR_PERF.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'HR_PERF.QUERY.FAILED',
} as const;

export const HR_PERF_MESSAGES = {
  LIST_OK: 'Staff performance analytics fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access staff performance analytics.',
  ERR_BRANCH_NOT_FOUND: 'Selected branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load staff performance analytics at this time.',
} as const;
