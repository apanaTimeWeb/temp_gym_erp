// RESPONSIBILITY: Centralizes canonical enums, limits, cache config, events, regexes, and error codes for attendance-dashboard (Rules 44, 50, 70, 95, 106).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

/** Date range filter presets matching FE toolbar (Rule 95 SCREAMING_SNAKE_CASE). */
export enum AttendanceDateRangeFilter {
  TODAY = 'TODAY',
  YESTERDAY = 'YESTERDAY',
  THIS_WEEK = 'THIS_WEEK',
  THIS_MONTH = 'THIS_MONTH',
  LAST_MONTH = 'LAST_MONTH',
  THIS_YEAR = 'THIS_YEAR',
  CUSTOM = 'CUSTOM',
}

/** Member attendance status filter including ALL sentinel. */
export enum MemberAttendanceStatusFilter {
  ALL = 'ALL',
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  LATE = 'LATE',
}

/** Canonical staff attendance roles (Rule 95 SCREAMING_SNAKE_CASE). */
export enum StaffAttendanceRole {
  MANAGER = 'MANAGER',
  SENIOR_TRAINER = 'SENIOR_TRAINER',
  TRAINER = 'TRAINER',
  FRONT_DESK = 'FRONT_DESK',
  MAINTENANCE = 'MAINTENANCE',
}

/** Staff list role filter discriminator. */
export enum StaffRoleFilter {
  ALL = 'ALL',
  MANAGER = 'MANAGER',
  STAFF = 'STAFF',
}

/** Canonical staff shift presets (Rule 95 SCREAMING_SNAKE_CASE). */
export enum StaffAttendanceShift {
  MORNING = 'MORNING',
  EVENING = 'EVENING',
  GENERAL = 'GENERAL',
}

/** Staff attendance status values for write payloads. */
export enum StaffAttendanceStatus {
  PRESENT = 'PRESENT',
  LATE = 'LATE',
  ON_LEAVE = 'ON_LEAVE',
  HALF_DAY = 'HALF_DAY',
}

/** Staff attendance status filter including ALL sentinel. */
export enum StaffStatusFilter {
  ALL = 'ALL',
  PRESENT = 'PRESENT',
  LATE = 'LATE',
  ON_LEAVE = 'ON_LEAVE',
  HALF_DAY = 'HALF_DAY',
}

export const ATTENDANCE_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
  MAX_SEARCH_LENGTH: 120,
  MAX_NAME_LENGTH: 120,
  MAX_NOTES_LENGTH: 300,
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  ALL_SENTINEL: 'ALL',
} as const;

export const ATTENDANCE_CACHE_CONFIG = {
  NAMESPACE: 'admin-attendance-dashboard',
  TTL_SECONDS: 45,
} as const;

export const ATTENDANCE_AUDIT_ENTITY = 'attendance_records';

export const ATTENDANCE_EVENTS = {
  STAFF_RECORD_CREATED: 'ATTENDANCE.STAFF_RECORD.CREATED',
  STAFF_RECORD_UPDATED: 'ATTENDANCE.STAFF_RECORD.UPDATED',
} as const;

export const ATTENDANCE_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  CIVIL_DATE: /^(\d{4})-(\d{2})-(\d{2})$/,
  CLOCK_TIME: /^(\d{1,2}):([0-5]\d)(?:\s?([AaPp][Mm]))?$/,
} as const;

export const ATTENDANCE_ERROR_CODES = {
  UNAUTHENTICATED: 'ATTENDANCE.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'ATTENDANCE.ID.INVALID',
  INVALID_DATE_RANGE: 'ATTENDANCE.DATE.INVALID_RANGE',
  INVALID_TIME_FORMAT: 'ATTENDANCE.TIME.INVALID_FORMAT',
  INVALID_TIME_ORDER: 'ATTENDANCE.TIME.INVALID_ORDER',
  NOT_FOUND: 'ATTENDANCE.RECORD.NOT_FOUND',
  BRANCH_NOT_FOUND: 'ATTENDANCE.BRANCH.NOT_FOUND',
  STAFF_NOT_FOUND: 'ATTENDANCE.STAFF.NOT_FOUND',
  DUPLICATE_RECORD: 'ATTENDANCE.RECORD.DUPLICATE',
  QUERY_FAILED: 'ATTENDANCE.QUERY.FAILED',
  MUTATION_FAILED: 'ATTENDANCE.MUTATION.FAILED',
} as const;

export const ATTENDANCE_MESSAGES = {
  RECORDS_LOADED: 'Attendance records loaded successfully.',
  SUMMARY_LOADED: 'Attendance summary loaded successfully.',
  TREND_LOADED: 'Attendance trend loaded successfully.',
  BRANCHES_LOADED: 'Branch references loaded successfully.',
  STAFF_RECORDS_LOADED: 'Staff attendance records loaded successfully.',
  STAFF_OPTIONS_LOADED: 'Staff reference options loaded successfully.',
  STAFF_RECORD_CREATED: 'Manual staff attendance recorded successfully.',
  STAFF_RECORD_UPDATED: 'Staff attendance punch updated successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access attendance dashboard.',
  ERR_INVALID_ID: 'Identifier must be a valid UUID.',
  ERR_INVALID_DATE_RANGE: 'Dates must be valid calendar dates with startDate <= endDate.',
  ERR_INVALID_TIME_FORMAT: 'Check-in/out time must be HH:mm, hh:mm AM/PM, or ISO timestamp.',
  ERR_INVALID_TIME_ORDER: 'Check-out time cannot be earlier than check-in time.',
  ERR_NOT_FOUND: 'Attendance record was not found for this gym.',
  ERR_BRANCH_NOT_FOUND: 'Branch was not found for this gym.',
  ERR_STAFF_NOT_FOUND: 'Staff member was not found for this gym.',
  ERR_DUPLICATE_RECORD: 'An attendance record already exists for this staff member on that date.',
  ERR_QUERY_FAILED: 'Unable to load attendance data at this time.',
  ERR_MUTATION_FAILED: 'Unable to save attendance changes at this time.',
} as const;
