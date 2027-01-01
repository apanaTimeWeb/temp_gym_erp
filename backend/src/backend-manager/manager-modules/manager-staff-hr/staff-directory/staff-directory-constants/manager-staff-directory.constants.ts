// RESPONSIBILITY: Module-local constants, error codes, limits, and regex patterns for staff-directory (Rules 5, 95, 107).
// FLOW: Controllers/DTOs/Domain/Services/Repositories -> import immutable constants.

export const STAFF_DIR_GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const;
export type StaffDirGender = (typeof STAFF_DIR_GENDERS)[number];

export const STAFF_DIR_SALARY_TYPES = ['MONTHLY', 'DAILY', 'Monthly', 'Daily'] as const;
export const STAFF_DIR_PAYMENT_CYCLES = ['Monthly', 'Bi-Weekly', 'Weekly'] as const;

export const STAFF_DIR_ERROR_CODES = {
  UNAUTHENTICATED: 'STAFF.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'STAFF.DIRECTORY.INVALID_ID',
  INVALID_MONTH: 'STAFF.ATTENDANCE.INVALID_MONTH',
  INVALID_PHONE: 'STAFF.DIRECTORY.INVALID_PHONE',
  EMPTY_UPDATE: 'STAFF.DIRECTORY.EMPTY_UPDATE',
  NOT_FOUND: 'STAFF.DIRECTORY.NOT_FOUND',
  DUPLICATE_EMAIL: 'STAFF.DIRECTORY.DUPLICATE_EMAIL',
  OPERATION_FAILED: 'STAFF.DIRECTORY.OPERATION_FAILED',
} as const;

export const STAFF_DIR_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LEN: 100,
  MAX_ATTENDANCE_ROWS: 62,
  DEFAULT_CURRENCY: 'INR',
} as const;

export const STAFF_DIR_MESSAGES = {
  LIST_FETCHED: 'Staff directory fetched.',
  DETAIL_FETCHED: 'Staff profile fetched.',
  ATTENDANCE_FETCHED: 'Staff attendance fetched.',
  CREATED: 'Staff member created.',
  UPDATED: 'Staff member updated.',
  DELETED: 'Staff member removed.',
} as const;

export const STAFF_DIR_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  MONTH: /^\d{4}-(0[1-9]|1[0-2])$/,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
} as const;
