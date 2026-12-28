// RESPONSIBILITY: Idempotent standalone seed fixture helper for operations-member-attendance local harness verification (Rules 0G-B, 55).
// FLOW: Harness / disposable local PG -> transactional upsert into TENANT_DB.attendance_records without duplicates.

import type { EntityManager } from 'typeorm';

export interface SeedMemberAttendanceInput {
  gymId: string;
  branchId: string;
  memberId: string;
  trainerId: string;
  attendanceDate: string;
}

/** Inserts an idempotent sample MEMBER attendance row inside a caller-owned transaction. */
export async function seedMemberAttendanceSample(manager: EntityManager, input: SeedMemberAttendanceInput): Promise<void> {
  await manager.query(
    `INSERT INTO "attendance_records" (
       "gym_id", "branch_id", "subject_type", "subject_id", "attendance_date",
       "status", "check_in_at", "session_type", "check_in_method", "trainer_id"
     )
     VALUES (
       $1::uuid, $2::uuid, 'MEMBER'::attend_subject_type_enum, $3::uuid, $4::date,
       'PRESENT'::attend_status_enum, now(), 'PT'::attend_session_type_enum, 'MANUAL'::attend_checkin_method_enum, $5::uuid
     )
     ON CONFLICT ("gym_id", "subject_type", "subject_id", "attendance_date") WHERE "deleted_at" IS NULL
     DO NOTHING`,
    [input.gymId, input.branchId, input.memberId, input.attendanceDate, input.trainerId],
  );
}
