// RESPONSIBILITY: Pure SQL-row to FE wire DTO mappers with phone masking and duration calculation (Rules 34, 35, 95).
// FLOW: ReadRepository / WriteRepository rows -> Mapper -> Wire DTOs.

import {
  computeDurationMinutes,
  formatCivilDate,
  maskPhoneNumber,
  toWireCheckInMethod,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-domain/trainer-operations-trainer-attendance.domain';

import type {
  RawAttendanceMemberLookupRow,
  RawAttendanceRecordRow,
  RawAttendanceStatsRow,
  TrainerAttendanceMemberBasicWire,
  TrainerAttendanceRecordWire,
  TrainerAttendanceStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';

function toValidDate(value: string | Date | null): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Maps a joined TENANT_DB.attendance_records row to FE-contracted TrainerAttendanceRecordWire. */
export function mapAttendanceRowToWire(row: RawAttendanceRecordRow): TrainerAttendanceRecordWire {
  const checkInDate = toValidDate(row.check_in_at);
  const checkOutDate = toValidDate(row.check_out_at);
  const durationMinutes = computeDurationMinutes(checkInDate, checkOutDate);
  const checkInMethod = toWireCheckInMethod(row.check_in_method);
  const memberPhone = maskPhoneNumber(row.member_phone);
  const staffPhone = maskPhoneNumber(row.staff_phone);
  return {
    id: row.id,
    type: row.subject_type,
    date: formatCivilDate(row.attendance_date),
    ...(checkInDate ? { checkIn: checkInDate.toISOString() } : {}),
    ...(checkOutDate ? { checkOut: checkOutDate.toISOString() } : {}),
    ...(durationMinutes !== undefined ? { durationMinutes } : {}),
    ...(checkInMethod ? { checkInMethod } : {}),
    ...(row.admin_notes ? { notes: row.admin_notes } : {}),
    ...(row.subject_type === 'STAFF' ? { staffId: row.subject_id } : {}),
    ...(row.subject_type === 'MEMBER' ? { memberId: row.subject_id } : {}),
    ...(row.subject_type === 'MEMBER' && row.member_name
      ? { member: { id: row.subject_id, name: row.member_name, ...(memberPhone ? { phone: memberPhone } : {}) } }
      : {}),
    ...(row.subject_type === 'STAFF' && row.staff_name
      ? { staff: { id: row.subject_id, name: row.staff_name, ...(staffPhone ? { phone: staffPhone } : {}) } }
      : {}),
  };
}

/** Maps aggregate SQL count row safely into integer stats wire object. */
export function mapStatsRowToWire(row: RawAttendanceStatsRow | undefined): TrainerAttendanceStatsWire {
  return {
    totalCheckIns: Number(row?.total_check_ins ?? 0),
    memberCheckIns: Number(row?.member_check_ins ?? 0),
    staffCheckIns: Number(row?.staff_check_ins ?? 0),
  };
}

/** Maps active assigned member lookup row with masked phone PII (Rule 35). */
export function mapMemberBasicRowToWire(row: RawAttendanceMemberLookupRow): TrainerAttendanceMemberBasicWire {
  const maskedPhone = maskPhoneNumber(row.phone);
  return {
    id: row.id,
    name: row.full_name,
    ...(maskedPhone ? { phone: maskedPhone } : {}),
  };
}
