// RESPONSIBILITY: Transactional, idempotent disposable-DB seed helper for attendance-dashboard (zero prod execution).
// FLOW: Disposable PG runner -> seedAttendanceFixture() -> repeat-safe synthetic attendance record scoped to test gymId.

import type { EntityManager } from 'typeorm';

export interface AttendanceSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly subjectType: 'MEMBER' | 'STAFF';
  readonly subjectId: string;
  readonly attendanceDate: string;
  readonly status: 'PRESENT' | 'ABSENT' | 'LATE' | 'ON_LEAVE';
  readonly checkInAt?: string | null;
  readonly checkOutAt?: string | null;
  readonly sessionType?: 'GENERAL' | 'PT' | 'CLASS' | null;
  readonly checkInMethod?: 'QR' | 'MANUAL' | 'BIOMETRIC' | null;
  readonly staffRoleLabel?: string | null;
  readonly shiftLabel?: string | null;
  readonly adminNotes?: string | null;
}

/** Inserts one attendance record idempotently for disposable PostgreSQL verification. */
export async function seedAttendanceFixture(
  manager: EntityManager,
  input: AttendanceSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "attendance_records" (
       "id", "gym_id", "branch_id", "subject_type", "subject_id", "attendance_date",
       "status", "check_in_at", "check_out_at", "session_type", "check_in_method",
       "staff_role_label", "shift_label", "admin_notes"
     )
     VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::"attend_subject_type_enum", $5::uuid, $6::date,
       $7::"attend_status_enum", $8::timestamptz, $9::timestamptz,
       $10::"attend_session_type_enum", $11::"attend_checkin_method_enum",
       $12, $13, $14
     )
     ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.branchId,
      input.subjectType,
      input.subjectId,
      input.attendanceDate,
      input.status,
      input.checkInAt ?? null,
      input.checkOutAt ?? null,
      input.sessionType ?? null,
      input.checkInMethod ?? null,
      input.staffRoleLabel ?? null,
      input.shiftLabel ?? null,
      input.adminNotes ?? null,
    ],
  );
}
