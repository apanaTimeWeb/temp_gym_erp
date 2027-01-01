// RESPONSIBILITY: Owns local constants, enums, endpoints, events, and message keys for operations-trainer-attendance (Rules 0H, 49, 95).
// FLOW: Imported locally by operations-trainer-attendance controllers, services, repositories, DTOs, and tests (strict WET).

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const TRAINER_ATTENDANCE_SUBJECT_TYPES = ['MEMBER', 'STAFF'] as const;
export type TrainerAttendanceSubjectType = (typeof TRAINER_ATTENDANCE_SUBJECT_TYPES)[number];

export const TRAINER_ATTENDANCE_DATE_FILTERS = [
  'ALL_TIME',
  'TODAY',
  'YESTERDAY',
  'LAST_7_DAYS',
  'THIS_MONTH',
] as const;
export type TrainerAttendanceDateFilter = (typeof TRAINER_ATTENDANCE_DATE_FILTERS)[number];

export const TRAINER_ATTENDANCE_SORT_FIELDS = [
  'name',
  'type',
  'date',
  'checkIn',
  'checkOut',
  'durationMinutes',
  'checkInMethod',
] as const;
export type TrainerAttendanceSortField = (typeof TRAINER_ATTENDANCE_SORT_FIELDS)[number];

export const TRAINER_ATTENDANCE_SORT_DIRECTIONS = ['asc', 'desc'] as const;
export type TrainerAttendanceSortDirection = (typeof TRAINER_ATTENDANCE_SORT_DIRECTIONS)[number];

export const TRAINER_ATTENDANCE_DB_METHODS = ['QR', 'MANUAL', 'BIOMETRIC'] as const;
export type TrainerAttendanceDbMethod = (typeof TRAINER_ATTENDANCE_DB_METHODS)[number];

export const TRAINER_ATTENDANCE_METHOD_LABELS: Record<TrainerAttendanceDbMethod, string> = {
  QR: 'QR Code',
  MANUAL: 'Manual',
  BIOMETRIC: 'Biometric',
};

export const TRAINER_ATTENDANCE_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const TRAINER_ATTENDANCE_AUDIT_ENTITY = 'attendance_records';
export const TRAINER_ATTENDANCE_MAX_NOTES_LEN = 300;
export const TRAINER_ATTENDANCE_MAX_SEARCH_LEN = 80;
export const TRAINER_ATTENDANCE_DEFAULT_PAGE = 1;
export const TRAINER_ATTENDANCE_DEFAULT_LIMIT = 10;
export const TRAINER_ATTENDANCE_MAX_LIMIT = 100;

export const TRAINER_ATTENDANCE_ENDPOINTS = {
  CREATE: 'POST:/api/v1/trainer/attendance',
  CHECKOUT: 'POST:/api/v1/trainer/trainer_attendance/checkout/:staffId',
} as const;

export const TRAINER_ATTENDANCE_EVENTS = {
  STAFF_CHECKED_IN: EVENT_REGISTRY.TRAINER.ATTENDANCE_STAFF_CHECKED_IN,
  STAFF_CHECKED_OUT: EVENT_REGISTRY.TRAINER.ATTENDANCE_STAFF_CHECKED_OUT,
  RECORD_CREATED: EVENT_REGISTRY.TRAINER.ATTENDANCE_RECORD_CREATED,
} as const;

export const TRAINER_ATTENDANCE_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_ATTENDANCE.AUTH.UNAUTHENTICATED',
  STAFF_MISSING: 'TRAINER_ATTENDANCE.STAFF.NOT_FOUND',
  FORBIDDEN_SCOPE: 'TRAINER_ATTENDANCE.ACCESS.FORBIDDEN',
  MEMBER_NOT_FOUND: 'TRAINER_ATTENDANCE.MEMBER.NOT_FOUND',
  MEMBER_NOT_ASSIGNED: 'TRAINER_ATTENDANCE.MEMBER.NOT_ASSIGNED',
  INVALID_PAYLOAD: 'TRAINER_ATTENDANCE.PAYLOAD.INVALID',
  INVALID_TIME_RANGE: 'TRAINER_ATTENDANCE.TIME_RANGE.INVALID',
  ALREADY_CHECKED_IN: 'TRAINER_ATTENDANCE.CHECKIN.ALREADY_EXISTS',
  OPEN_RECORD_NOT_FOUND: 'TRAINER_ATTENDANCE.CHECKOUT.NOT_FOUND',
  ALREADY_CHECKED_OUT: 'TRAINER_ATTENDANCE.CHECKOUT.ALREADY_DONE',
} as const;

export const TRAINER_ATTENDANCE_MESSAGES = {
  LIST_FETCHED: 'Attendance records fetched successfully',
  STATS_FETCHED: 'Attendance stats fetched successfully',
  MEMBERS_FETCHED: 'Attendance members fetched successfully',
  SELF_CHECKIN_CREATED: 'Check-in recorded.',
  RECORD_CREATED: 'Attendance record created successfully',
  CHECKOUT_RECORDED: 'Check-out recorded.',
} as const;
