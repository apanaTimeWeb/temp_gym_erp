// RESPONSIBILITY: Centralizes cache config, limits, regex patterns, error codes, and safe messages for attendance-reports.
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

export const ATTENDANCE_REPORTS_CACHE_CONFIG = {
  NAMESPACE: 'admin_attendance_reports',
  TTL_SECONDS: 45,
} as const;

export const ATTENDANCE_REPORTS_LIMITS = {
  MAX_RANGE_DAYS: 366,
} as const;

export const ATTENDANCE_REPORTS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const WEEKDAY_FULL_NAMES: readonly string[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const WEEKDAY_SHORT_NAMES: readonly string[] = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
];

export const ATTENDANCE_REPORTS_ERROR_CODES = {
  UNAUTHENTICATED: 'ATTENDANCE_REPORTS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'ATTENDANCE_REPORTS.ID.INVALID',
  INVALID_DATES: 'ATTENDANCE_REPORTS.DATES.INVALID',
  BRANCH_NOT_FOUND: 'ATTENDANCE_REPORTS.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'ATTENDANCE_REPORTS.QUERY.FAILED',
} as const;

export const ATTENDANCE_REPORTS_MESSAGES = {
  REPORT_OK: 'Attendance report fetched successfully.',
  BRANCH_REFS_OK: 'Attendance report branch references fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to view attendance reports.',
  ERR_INVALID_ID: 'Branch identifier must be a valid UUID.',
  ERR_INVALID_DATES: 'Report from/to must be valid calendar dates with span <= 366 days.',
  ERR_BRANCH_NOT_FOUND: 'Requested branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load attendance report at this time.',
} as const;
