// RESPONSIBILITY: Repeat-safe disposable PG seed helper for attendance-reports read verification.
// FLOW: Disposable PG verification script -> seedAttendanceReportRecord() -> idempotent INSERT ON CONFLICT DO NOTHING.

import type { EntityManager } from 'typeorm';

export interface AttendanceReportSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly subjectId: string;
  readonly attendanceDate: string;
  readonly status: 'PRESENT' | 'ABSENT' | 'LATE' | 'ON_LEAVE';
  readonly subjectType?: 'MEMBER' | 'STAFF';
}

/** Inserts a deterministic attendance_records row idempotently (safe to call twice). */
export async function seedAttendanceReportRecord(
  manager: EntityManager,
  input: AttendanceReportSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "attendance_records" (
       "id", "gym_id", "branch_id", "subject_type", "subject_id", "attendance_date", "status"
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::"attend_subject_type_enum", $5::uuid, $6::date, $7::"attend_status_enum"
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.branchId,
      input.subjectType ?? 'MEMBER',
      input.subjectId,
      input.attendanceDate,
      input.status,
    ],
  );
}
