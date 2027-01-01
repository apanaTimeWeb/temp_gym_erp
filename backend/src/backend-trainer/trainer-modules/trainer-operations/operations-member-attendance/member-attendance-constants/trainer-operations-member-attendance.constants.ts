// RESPONSIBILITY: Owns local constants, enums, endpoints, events, and message keys for operations-member-attendance (Rules 0H, 49, 95).
// FLOW: Imported locally by operations-member-attendance controllers, services, repositories, DTOs, and tests (strict WET).

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const MEMBER_ATTENDANCE_DATE_FILTERS = ['ALL_TIME', 'TODAY', 'YESTERDAY', 'LAST_7_DAYS', 'THIS_MONTH'] as const;
export type MemberAttendanceDateFilter = (typeof MEMBER_ATTENDANCE_DATE_FILTERS)[number];

export const MEMBER_ATTENDANCE_SORT_FIELDS = ['name', 'type', 'date', 'checkIn', 'checkOut', 'durationMinutes', 'checkInMethod'] as const;
export type MemberAttendanceSortField = (typeof MEMBER_ATTENDANCE_SORT_FIELDS)[number];

export const MEMBER_ATTENDANCE_SORT_DIRECTIONS = ['asc', 'desc'] as const;
export type MemberAttendanceSortDirection = (typeof MEMBER_ATTENDANCE_SORT_DIRECTIONS)[number];

export const MEMBER_ATTENDANCE_WIRE_SESSION_TYPES = ['General', 'PT', 'Class'] as const;
export type MemberAttendanceWireSessionType = (typeof MEMBER_ATTENDANCE_WIRE_SESSION_TYPES)[number];

export const MEMBER_ATTENDANCE_DB_SESSION_TYPES = ['GENERAL', 'PT', 'CLASS'] as const;
export type MemberAttendanceDbSessionType = (typeof MEMBER_ATTENDANCE_DB_SESSION_TYPES)[number];

export const MEMBER_ATTENDANCE_SESSION_TO_DB: Record<MemberAttendanceWireSessionType, MemberAttendanceDbSessionType> = {
  General: 'GENERAL',
  PT: 'PT',
  Class: 'CLASS',
};

export const MEMBER_ATTENDANCE_SESSION_TO_WIRE: Record<MemberAttendanceDbSessionType, MemberAttendanceWireSessionType> = {
  GENERAL: 'General',
  PT: 'PT',
  CLASS: 'Class',
};

export const MEMBER_ATTENDANCE_DB_METHODS = ['QR', 'MANUAL', 'BIOMETRIC'] as const;
export type MemberAttendanceDbMethod = (typeof MEMBER_ATTENDANCE_DB_METHODS)[number];

export const MEMBER_ATTENDANCE_METHOD_LABELS: Record<MemberAttendanceDbMethod, string> = {
  QR: 'QR Code',
  MANUAL: 'Manual',
  BIOMETRIC: 'Biometric',
};

export const MEMBER_ATTENDANCE_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MEMBER_ATTENDANCE_AUDIT_ENTITY = 'attendance_records';
export const MEMBER_ATTENDANCE_MAX_NOTES_LEN = 300;
export const MEMBER_ATTENDANCE_MAX_SEARCH_LEN = 120;
export const MEMBER_ATTENDANCE_DEFAULT_PAGE = 1;
export const MEMBER_ATTENDANCE_DEFAULT_LIMIT = 10;

export const MEMBER_ATTENDANCE_ENDPOINTS = {
  CREATE: 'POST:/api/v1/trainer/trainer_member_attendance',
  CHECKOUT: 'POST:/api/v1/trainer/trainer_member_attendance/checkout/:id',
} as const;

export const MEMBER_ATTENDANCE_EVENTS = {
  RECORD_CREATED: EVENT_REGISTRY.TRAINER.MEMBER_ATTENDANCE_CREATED,
  RECORD_CHECKED_OUT: EVENT_REGISTRY.TRAINER.MEMBER_ATTENDANCE_CHECKED_OUT,
} as const;

export const MEMBER_ATTENDANCE_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_MEMBER_ATTENDANCE.AUTH.UNAUTHENTICATED',
  STAFF_MISSING: 'TRAINER_MEMBER_ATTENDANCE.STAFF.NOT_FOUND',
  MEMBER_NOT_FOUND: 'TRAINER_MEMBER_ATTENDANCE.MEMBER.NOT_FOUND',
  MEMBER_NOT_ASSIGNED: 'TRAINER_MEMBER_ATTENDANCE.MEMBER.NOT_ASSIGNED',
  RECORD_NOT_FOUND: 'TRAINER_MEMBER_ATTENDANCE.RECORD.NOT_FOUND',
  FORBIDDEN_RECORD: 'TRAINER_MEMBER_ATTENDANCE.RECORD.FORBIDDEN',
  INVALID_PAYLOAD: 'TRAINER_MEMBER_ATTENDANCE.PAYLOAD.INVALID',
  INVALID_TIME_RANGE: 'TRAINER_MEMBER_ATTENDANCE.TIME_RANGE.INVALID',
  ALREADY_RECORDED: 'TRAINER_MEMBER_ATTENDANCE.RECORD.ALREADY_EXISTS',
  ALREADY_CHECKED_OUT: 'TRAINER_MEMBER_ATTENDANCE.CHECKOUT.ALREADY_DONE',
} as const;

export const MEMBER_ATTENDANCE_MESSAGES = {
  LIST_FETCHED: 'Member attendance records fetched successfully',
  STATS_FETCHED: 'Member attendance stats fetched successfully',
  MEMBERS_FETCHED: 'Assigned attendance members fetched successfully',
  RECORD_CREATED: 'Attendance record created successfully',
  CHECKOUT_RECORDED: 'Check-out recorded.',
} as const;
