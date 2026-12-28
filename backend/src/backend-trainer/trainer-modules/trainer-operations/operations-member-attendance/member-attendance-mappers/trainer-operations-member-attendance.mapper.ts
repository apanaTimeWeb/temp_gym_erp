// RESPONSIBILITY: Pure SQL-row to FE wire DTO mappers with phone masking, sessionType, and duration math (Rules 34, 35, 95).
// FLOW: ReadRepository / WriteRepository rows -> Mapper -> Wire DTOs.

import {
  computeMemberDurationMinutes,
  formatMemberAttendanceDate,
  maskMemberPhone,
  toWireMethodLabel,
  toWireSessionType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-domain/trainer-operations-member-attendance.domain';

import type {
  MemberAttendanceBasicWire,
  MemberAttendanceRecordWire,
  MemberAttendanceStatsWire,
  RawMemberAttendanceMemberRow,
  RawMemberAttendanceRecordRow,
  RawMemberAttendanceStatsRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';

function toValidDate(value: string | Date | null): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Maps a joined MEMBER attendance_records row to FE-contracted MemberAttendanceRecordWire. */
export function mapMemberAttendanceRowToWire(row: RawMemberAttendanceRecordRow): MemberAttendanceRecordWire {
  const checkInDate = toValidDate(row.check_in_at);
  const checkOutDate = toValidDate(row.check_out_at);
  const durationMinutes = computeMemberDurationMinutes(checkInDate, checkOutDate);
  const checkInMethod = toWireMethodLabel(row.check_in_method);
  const sessionType = toWireSessionType(row.session_type);
  const memberPhone = maskMemberPhone(row.member_phone);
  return {
    id: row.id,
    type: 'MEMBER',
    date: formatMemberAttendanceDate(row.attendance_date),
    ...(checkInDate ? { checkIn: checkInDate.toISOString() } : {}),
    ...(checkOutDate ? { checkOut: checkOutDate.toISOString() } : {}),
    ...(durationMinutes !== undefined ? { durationMinutes } : {}),
    ...(checkInMethod ? { checkInMethod } : {}),
    ...(sessionType ? { sessionType } : {}),
    ...(row.admin_notes ? { notes: row.admin_notes } : {}),
    memberId: row.subject_id,
    ...(row.member_name ? { member: { id: row.subject_id, name: row.member_name, ...(memberPhone ? { phone: memberPhone } : {}) } } : {}),
  };
}

/** Maps aggregate SQL count row safely into integer stats wire object. */
export function mapMemberStatsRowToWire(row: RawMemberAttendanceStatsRow | undefined): MemberAttendanceStatsWire {
  return {
    totalCheckIns: Number(row?.total_check_ins ?? 0),
    memberCheckIns: Number(row?.member_check_ins ?? 0),
    staffCheckIns: Number(row?.staff_check_ins ?? 0),
  };
}

/** Maps active PT-assigned member lookup row with masked phone PII (Rule 35). */
export function mapMemberAttendanceBasicToWire(row: RawMemberAttendanceMemberRow): MemberAttendanceBasicWire {
  const phone = maskMemberPhone(row.phone);
  return { id: row.id, name: row.full_name, ...(phone ? { phone } : {}) };
}
