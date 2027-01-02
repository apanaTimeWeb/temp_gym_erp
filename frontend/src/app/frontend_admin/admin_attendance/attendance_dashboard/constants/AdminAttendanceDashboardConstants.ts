// RESPONSIBILITY: Canonical feature-owned static constants and business UI configuration for attendance_dashboard.
// DATA FLOW: feature hook/API/component → stable feature constants → requests and UI controls.

import type { DateRangeFilter } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardTypes';
import type {
  StaffAttendanceRole,
  StaffAttendanceShift,
  StaffAttendanceStatus,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';

export const ATTENDANCE_ITEMS_PER_PAGE = 10;
export const STAFF_ATTENDANCE_ITEMS_PER_PAGE = 10;
export const STAFF_NAME_MAX_LENGTH = 120;
export const ADMIN_NOTES_MAX_LENGTH = 300;
export const TIME_FORMAT_REGEX = /^(?:[01]?\d|2[0-3]):[0-5]\d(?:\s?[AaPp][Mm])?$/;

export const DATE_RANGE_OPTIONS: { value: DateRangeFilter; labelKey: string }[] = [
  { value: 'TODAY', labelKey: 'attendance.static.today' },
  { value: 'YESTERDAY', labelKey: 'attendance.static.yesterday' },
  { value: 'THIS_WEEK', labelKey: 'attendance.static.this_week' },
  { value: 'THIS_MONTH', labelKey: 'attendance.static.this_month' },
  { value: 'LAST_MONTH', labelKey: 'attendance.static.last_month' },
  { value: 'THIS_YEAR', labelKey: 'attendance.static.this_year' },
  { value: 'CUSTOM', labelKey: 'attendance.static.custom' },
];

export const ATTENDANCE_STATUS_VALUES = { PRESENT: 'PRESENT', ABSENT: 'ABSENT', LATE: 'LATE' } as const;

export const ATTENDANCE_STATUS_LABEL_KEYS: Record<string, string> = {
  PRESENT: 'attendance.static.present',
  LATE: 'attendance.static.late',
  ABSENT: 'attendance.static.absent',
};

export const ATTENDANCE_STATUS_OPTIONS = [
  { value: 'ALL', labelKey: 'attendance.static.all_status' },
  { value: 'PRESENT', labelKey: 'attendance.static.present' },
  { value: 'LATE', labelKey: 'attendance.static.late' },
  { value: 'ABSENT', labelKey: 'attendance.static.absent' },
] as const;

export const ATTENDANCE_TABLE_HEADER_KEYS = [
  'attendance.table.member',
  'attendance.table.branch',
  'attendance.table.plan',
  'attendance.table.trainer',
  'attendance.table.checkIn',
  'attendance.table.checkOut',
  'attendance.table.duration',
  'attendance.table.status',
] as const;

export const STAFF_ATTENDANCE_TABLE_HEADER_KEYS = [
  'attendance.staff.table.staffMember',
  'attendance.staff.table.role',
  'attendance.staff.table.branch',
  'attendance.staff.table.shift',
  'attendance.staff.table.checkIn',
  'attendance.staff.table.checkOut',
  'attendance.staff.table.duration',
  'attendance.staff.table.status',
  'attendance.staff.table.actions',
] as const;

export const STAFF_ROLE_LABEL_KEYS: Record<StaffAttendanceRole, string> = {
  MANAGER: 'attendance.staff.roles.manager',
  SENIOR_TRAINER: 'attendance.staff.roles.seniorTrainer',
  TRAINER: 'attendance.staff.roles.trainer',
  FRONT_DESK: 'attendance.staff.roles.frontDesk',
  MAINTENANCE: 'attendance.staff.roles.maintenance',
};

export const STAFF_SHIFT_LABEL_KEYS: Record<StaffAttendanceShift, string> = {
  MORNING: 'attendance.staff.shifts.morning',
  EVENING: 'attendance.staff.shifts.evening',
  GENERAL: 'attendance.staff.shifts.general',
};

export const STAFF_ROLE_OPTIONS: ReadonlyArray<{ value: StaffAttendanceRole; labelKey: string }> = [
  { value: 'MANAGER', labelKey: STAFF_ROLE_LABEL_KEYS.MANAGER },
  { value: 'SENIOR_TRAINER', labelKey: STAFF_ROLE_LABEL_KEYS.SENIOR_TRAINER },
  { value: 'TRAINER', labelKey: STAFF_ROLE_LABEL_KEYS.TRAINER },
  { value: 'FRONT_DESK', labelKey: STAFF_ROLE_LABEL_KEYS.FRONT_DESK },
  { value: 'MAINTENANCE', labelKey: STAFF_ROLE_LABEL_KEYS.MAINTENANCE },
];

export const STAFF_SHIFT_OPTIONS: ReadonlyArray<{ value: StaffAttendanceShift; labelKey: string }> = [
  { value: 'MORNING', labelKey: STAFF_SHIFT_LABEL_KEYS.MORNING },
  { value: 'EVENING', labelKey: STAFF_SHIFT_LABEL_KEYS.EVENING },
  { value: 'GENERAL', labelKey: STAFF_SHIFT_LABEL_KEYS.GENERAL },
];

export const STAFF_STATUS_OPTIONS: ReadonlyArray<{ value: StaffAttendanceStatus; labelKey: string }> = [
  { value: 'PRESENT', labelKey: 'attendance.staff.statuses.present' },
  { value: 'LATE', labelKey: 'attendance.staff.statuses.lateArrival' },
  { value: 'HALF_DAY', labelKey: 'attendance.staff.statuses.halfDay' },
  { value: 'ON_LEAVE', labelKey: 'attendance.staff.statuses.onLeave' },
];

export const STAFF_FILTER_ROLE_OPTIONS = [
  { value: 'ALL', labelKey: 'attendance.staff.filters.allRoles' },
  { value: 'MANAGER', labelKey: 'attendance.staff.filters.managersOnly' },
  { value: 'STAFF', labelKey: 'attendance.staff.filters.staffOnly' },
] as const;

export const STAFF_FILTER_STATUS_OPTIONS = [
  { value: 'ALL', labelKey: 'attendance.staff.filters.allStatuses' },
  { value: 'PRESENT', labelKey: 'attendance.static.present' },
  { value: 'LATE', labelKey: 'attendance.static.late' },
  { value: 'HALF_DAY', labelKey: 'attendance.staff.statuses.halfDay' },
  { value: 'ON_LEAVE', labelKey: 'attendance.staff.statuses.onLeave' },
] as const;
