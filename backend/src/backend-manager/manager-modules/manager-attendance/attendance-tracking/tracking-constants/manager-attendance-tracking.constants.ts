// RESPONSIBILITY: Module-local constants, error codes, i18n keys, enums & bounds for attendance-tracking (Rules 0H, 5, 95, 107).
export const ATTENDANCE_AUDIT_ENTITY = 'attendance_record' as const;

export const ATTENDANCE_MESSAGES = {
  MARKED: 'Attendance marked successfully.',
  CHECKED_OUT: 'Checked out successfully.',
} as const;

export const ATTENDANCE_ERROR_CODES = {
  UNAUTHENTICATED: 'ATTENDANCE.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'ATTENDANCE.RECORD.INVALID_ID',
  INVALID_DATE: 'ATTENDANCE.RECORD.INVALID_DATE',
  INVALID_TIME: 'ATTENDANCE.RECORD.INVALID_TIME',
  INVALID_SUBJECT: 'ATTENDANCE.RECORD.INVALID_SUBJECT',
  NOT_FOUND: 'ATTENDANCE.RECORD.NOT_FOUND',
  SUBJECT_NOT_FOUND: 'ATTENDANCE.SUBJECT.NOT_FOUND',
  DUPLICATE: 'ATTENDANCE.RECORD.DUPLICATE',
  ALREADY_CHECKED_OUT: 'ATTENDANCE.CHECKOUT.ALREADY_CHECKED_OUT',
  NOT_CHECKED_IN: 'ATTENDANCE.CHECKOUT.NOT_CHECKED_IN',
  QUERY_FAILED: 'ATTENDANCE.RECORD.QUERY_FAILED',
  MUTATION_FAILED: 'ATTENDANCE.RECORD.MUTATION_FAILED',
} as const;

export const ATTENDANCE_I18N_KEYS = {
  UNAUTHENTICATED: 'attendance_tracking.errors.unauthenticated',
  INVALID_ID: 'attendance_tracking.errors.invalid_id',
  INVALID_DATE: 'attendance_tracking.errors.invalid_date',
  INVALID_TIME: 'attendance_tracking.errors.invalid_time',
  INVALID_SUBJECT: 'attendance_tracking.errors.invalid_subject',
  NOT_FOUND: 'attendance_tracking.errors.not_found',
  SUBJECT_NOT_FOUND: 'attendance_tracking.errors.subject_not_found',
  DUPLICATE: 'attendance_tracking.errors.duplicate',
  ALREADY_CHECKED_OUT: 'attendance_tracking.errors.already_checked_out',
  NOT_CHECKED_IN: 'attendance_tracking.errors.not_checked_in',
  QUERY_FAILED: 'attendance_tracking.errors.query_failed',
  MUTATION_FAILED: 'attendance_tracking.errors.mutation_failed',
} as const;

export const ATTENDANCE_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  CIVIL_DATE: /^(\d{4})-(\d{2})-(\d{2})$/,
  MONTH_KEY: /^(\d{4})-(\d{2})$/,
  CLOCK_TIME: /^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*(AM|PM))?$/i,
} as const;

export const ATTENDANCE_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LOOKUP_LIMIT: 100,
  MAX_SEARCH_LEN: 120,
  MAX_NOTES_LEN: 300,
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
} as const;

export const ATTENDANCE_CACHE_CONFIG = {
  NAMESPACE: 'manager:attendance-tracking',
  LIST_VERSION_KEY: 'list-version',
  TTL_SECONDS: 300,
} as const;

export type DbSubjectType = 'MEMBER' | 'STAFF';
export type DbAttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'ON_LEAVE' | 'HALF_DAY';
export type DbSessionType = 'GENERAL' | 'PT' | 'CLASS';
export type DbCheckInMethod = 'QR' | 'MANUAL' | 'BIOMETRIC';
export type WireAttendanceStatus = 'PRESENT' | 'LATE' | 'LEAVE' | 'ABSENT' | 'HALF_DAY';
export type WireSessionType = 'General' | 'PT' | 'Class';
export type WireCheckInMethod = 'QR' | 'Manual' | 'Biometric';
export type WireMemberStatus = 'ACTIVE' | 'PENDING' | 'EXPIRED' | 'FROZEN' | 'SUSPENDED' | 'BANNED';
export type WireStaffStatus = 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE';
