// RESPONSIBILITY: Idempotent standalone seed fixture helper for operations-trainer-attendance local harness verification (Rules 0G-B, 55).
// FLOW: Harness / disposable local PG -> transactional upsert into TENANT_DB.attendance_records without duplicates.

import type { EntityManager } from 'typeorm';

export interface SeedTrainerAttendanceFixtureInput {
  gymId: string;
  branchId: string;
  staffId: string;
  attendanceDate: string;
}

/** Inserts an idempotent sample STAFF attendance row inside a caller-owned transaction (safe on repeat runs). */
export async function seedTrainerAttendanceSample(
  manager: EntityManager,
  input: SeedTrainerAttendanceFixtureInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "attendance_records" (
       "gym_id", "branch_id", "subject_type", "subject_id", "attendance_date",
       "status", "check_in_at", "check_in_method"
     )
     VALUES (
       $1::uuid, $2::uuid, 'STAFF'::attend_subject_type_enum, $3::uuid, $4::date,
       'PRESENT'::attend_status_enum, now(), 'MANUAL'::attend_checkin_method_enum
     )
     ON CONFLICT ("gym_id", "subject_type", "subject_id", "attendance_date") WHERE "deleted_at" IS NULL
     DO NOTHING`,
    [input.gymId, input.branchId, input.staffId, input.attendanceDate],
  );
}
