// RESPONSIBILITY: Pure SQL-row to FE wire mappers for attendance records, member snapshots & staff snapshots (Rules 34, 35, 95).
import {
  computeDurationMinutes,
  formatCivilDate,
  maskPhone,
  toWireMemberStatus,
  toWireMethod,
  toWireSession,
  toWireStaffStatus,
  toWireStatus,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-domain/manager-attendance-tracking.domain';

import type {
  AttendanceWire,
  MemberSnapshotWire,
  RawAttendanceRow,
  RawMemberSnapshotRow,
  RawStaffSnapshotRow,
  StaffSnapshotWire,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';

function toValidDate(value: string | Date | null): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Maps joined attendance_records row to FE-contracted AttendanceWire including UUID subject IDs & omitting null optionals. */
export function toAttendanceWire(row: RawAttendanceRow): AttendanceWire {
  const checkInDate = toValidDate(row.check_in_at);
  const checkOutDate = toValidDate(row.check_out_at);
  const durationMinutes = computeDurationMinutes(checkInDate, checkOutDate);
  const sessionType = toWireSession(row.session_type);
  const checkInMethod = toWireMethod(row.check_in_method);
  const subjectName = row.subject_type === 'MEMBER' ? row.member_name : row.staff_name;
  return {
    id: row.id,
    ...(row.subject_type === 'MEMBER' ? { memberId: row.subject_id } : {}),
    ...(row.subject_type === 'STAFF' ? { staffId: row.subject_id } : {}),
    date: formatCivilDate(row.attendance_date),
    type: row.subject_type,
    status: toWireStatus(row.status),
    ...(checkInDate ? { checkIn: checkInDate.toISOString() } : {}),
    ...(checkOutDate ? { checkOut: checkOutDate.toISOString(), checkOutTime: checkOutDate.toISOString() } : {}),
    ...(row.trainer_id ? { trainerId: row.trainer_id } : {}),
    ...(row.trainer_name ? { trainerName: row.trainer_name } : {}),
    ...(sessionType ? { sessionType } : {}),
    ...(row.subject_type === 'MEMBER' && subjectName ? { member: { name: subjectName } } : {}),
    ...(row.subject_type === 'STAFF' && subjectName ? { staff: { name: subjectName } } : {}),
    ...(durationMinutes !== undefined ? { durationMinutes } : {}),
    ...(checkInMethod ? { checkInMethod } : {}),
  };
}

/** Maps member lookup row masking phone PII (Rule 35). */
export function toMemberSnapshotWire(row: RawMemberSnapshotRow): MemberSnapshotWire {
  return {
    id: row.id,
    name: row.full_name,
    phone: maskPhone(row.phone),
    status: toWireMemberStatus(row.status),
    ...(row.plan_name ? { planName: row.plan_name } : {}),
    ...(row.joined_date ? { joinDate: formatCivilDate(row.joined_date) } : {}),
  };
}

/** Maps staff lookup row masking phone PII (Rule 35). */
export function toStaffSnapshotWire(row: RawStaffSnapshotRow): StaffSnapshotWire {
  return {
    id: row.id,
    name: row.full_name,
    role: row.designation?.trim() || row.role_code?.trim() || 'STAFF',
    phone: maskPhone(row.phone),
    status: toWireStaffStatus(row.status),
  };
}
