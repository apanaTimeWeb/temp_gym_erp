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
  { value: 'today', labelKey: 'attendance.static.today' },
  { value: 'yesterday', labelKey: 'attendance.static.yesterday' },
  { value: 'this_week', labelKey: 'attendance.static.this_week' },
  { value: 'this_month', labelKey: 'attendance.static.this_month' },
  { value: 'last_month', labelKey: 'attendance.static.last_month' },
  { value: 'this_year', labelKey: 'attendance.static.this_year' },
  { value: 'custom', labelKey: 'attendance.static.custom' },
];

export const ATTENDANCE_STATUS_VALUES = { PRESENT: 'present', ABSENT: 'absent', LATE: 'late' } as const;

export const ATTENDANCE_STATUS_LABEL_KEYS: Record<string, string> = {
  present: 'attendance.static.present',
  late: 'attendance.static.late',
  absent: 'attendance.static.absent',
};

export const ATTENDANCE_STATUS_OPTIONS = [
  { value: 'all', labelKey: 'attendance.static.all_status' },
  { value: 'present', labelKey: 'attendance.static.present' },
  { value: 'late', labelKey: 'attendance.static.late' },
  { value: 'absent', labelKey: 'attendance.static.absent' },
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

export const STAFF_ROLE_OPTIONS: ReadonlyArray<{ value: StaffAttendanceRole; labelKey: string }> = [
  { value: 'Manager', labelKey: 'attendance.staff.roles.manager' },
  { value: 'Senior Trainer', labelKey: 'attendance.staff.roles.seniorTrainer' },
  { value: 'Trainer', labelKey: 'attendance.staff.roles.trainer' },
  { value: 'Front Desk', labelKey: 'attendance.staff.roles.frontDesk' },
  { value: 'Maintenance', labelKey: 'attendance.staff.roles.maintenance' },
];

export const STAFF_SHIFT_OPTIONS: ReadonlyArray<{ value: StaffAttendanceShift; labelKey: string }> = [
  { value: 'Morning (06:00 - 15:00)', labelKey: 'attendance.staff.shifts.morning' },
  { value: 'Evening (14:00 - 23:00)', labelKey: 'attendance.staff.shifts.evening' },
  { value: 'General (09:00 - 18:00)', labelKey: 'attendance.staff.shifts.general' },
];

export const STAFF_STATUS_OPTIONS: ReadonlyArray<{ value: StaffAttendanceStatus; labelKey: string }> = [
  { value: 'present', labelKey: 'attendance.staff.statuses.present' },
  { value: 'late', labelKey: 'attendance.staff.statuses.lateArrival' },
  { value: 'on-leave', labelKey: 'attendance.staff.statuses.onLeave' },
];

export const STAFF_FILTER_ROLE_OPTIONS = [
  { value: 'all', labelKey: 'attendance.staff.filters.allRoles' },
  { value: 'Manager', labelKey: 'attendance.staff.filters.managersOnly' },
  { value: 'Staff', labelKey: 'attendance.staff.filters.staffOnly' },
] as const;

export const STAFF_FILTER_STATUS_OPTIONS = [
  { value: 'all', labelKey: 'attendance.staff.filters.allStatuses' },
  { value: 'present', labelKey: 'attendance.static.present' },
  { value: 'late', labelKey: 'attendance.static.late' },
  { value: 'on-leave', labelKey: 'attendance.staff.statuses.onLeave' },
] as const;
