// RESPONSIBILITY: Pure mappers converting raw TENANT_DB attendance rows into masked wire DTOs (Rules 35, 71, 95).
// FLOW: Repositories -> mappers -> Services (phones masked, UTC ISO check-in/out, tenant-TZ display for staff).

import { StaffAttendanceStatus } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import {
  formatPunchDuration,
  maskMemberPhone,
  normalizeStaffRole,
  normalizeStaffShift,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-domain/admin-attendance-dashboard.domain';
import { AttendanceStatus } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/attendance-record.entity';

import type {
  MemberAttendanceWire,
  RawMemberAttendanceRow,
  RawStaffAttendanceRow,
  StaffAttendanceWire,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';

function toCivilDate(value: Date | string): string {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
  return value.length >= 10 ? value.slice(0, 10) : value;
}

function toIsoOrNull(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function formatClockInTz(value: Date | string | null | undefined, timezone: string): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hour12: true }).format(d);
}

/** Maps a member attendance SQL row into masked MemberAttendanceWire (Rule 35). */
export function mapMemberRowToWire(row: RawMemberAttendanceRow): MemberAttendanceWire {
  const out: {
    id: string;
    memberId: string;
    memberName: string;
    memberPhone: string;
    branchId: string;
    branchName: string;
    checkInTime: string | null;
    checkOutTime: string | null;
    date: string;
    status: MemberAttendanceWire['status'];
    planName: string;
    trainerId?: string;
    trainerName?: string;
    sessionType?: MemberAttendanceWire['sessionType'];
    checkInMethod?: MemberAttendanceWire['checkInMethod'];
  } = {
    id: row.id,
    memberId: row.member_id,
    memberName: row.member_name,
    memberPhone: maskMemberPhone(row.member_phone),
    branchId: row.branch_id,
    branchName: row.branch_name,
    checkInTime: toIsoOrNull(row.check_in_at),
    checkOutTime: toIsoOrNull(row.check_out_at),
    date: toCivilDate(row.attendance_date),
    status: row.status,
    planName: row.plan_name ?? '—',
  };
  if (row.trainer_id) out.trainerId = row.trainer_id;
  if (row.trainer_name) out.trainerName = row.trainer_name;
  if (row.session_type) out.sessionType = row.session_type;
  if (row.check_in_method) out.checkInMethod = row.check_in_method;
  return out;
}

/** Maps a staff attendance SQL row into StaffAttendanceWire anchored in tenant timezone. */
export function mapStaffRowToWire(row: RawStaffAttendanceRow, timezone: string): StaffAttendanceWire {
  const isLeave = row.status === AttendanceStatus.ON_LEAVE;
  const checkInDate = row.check_in_at ? new Date(row.check_in_at) : null;
  const checkOutDate = row.check_out_at ? new Date(row.check_out_at) : null;
  const status = isLeave
    ? StaffAttendanceStatus.ON_LEAVE
    : row.status === AttendanceStatus.HALF_DAY
      ? StaffAttendanceStatus.HALF_DAY
      : row.status === AttendanceStatus.LATE
        ? StaffAttendanceStatus.LATE
        : StaffAttendanceStatus.PRESENT;

  return {
    id: row.id,
    staffId: row.staff_id,
    name: row.staff_name,
    role: normalizeStaffRole(row.staff_role_label ?? row.role_code),
    branchName: row.branch_name,
    shift: normalizeStaffShift(row.shift_label),
    checkInTime: isLeave ? '—' : formatClockInTz(row.check_in_at, timezone),
    checkOutTime: isLeave || !row.check_out_at ? null : formatClockInTz(row.check_out_at, timezone),
    duration: formatPunchDuration(checkInDate, checkOutDate, isLeave),
    status,
    date: toCivilDate(row.attendance_date),
    adminNotes: row.admin_notes ?? null,
  };
}
