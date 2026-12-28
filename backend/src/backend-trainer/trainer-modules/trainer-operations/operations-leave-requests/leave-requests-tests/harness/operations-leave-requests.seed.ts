// RESPONSIBILITY: Idempotent standalone seed fixture helper for operations-leave-requests local harness verification (Rules 0G-B, 55).
// FLOW: Harness / disposable local PG -> transactional idempotent insert into TENANT_DB.trainer_leave_requests.

import type { EntityManager } from 'typeorm';

export interface SeedTrainerLeaveInput {
  gymId: string;
  branchId: string;
  staffId: string;
  startDate: string;
  endDate: string;
  reason: string;
}

/** Inserts a PENDING leave row only when no matching active row exists for the same staff & date range. */
export async function seedTrainerLeaveSample(manager: EntityManager, input: SeedTrainerLeaveInput): Promise<void> {
  await manager.query(
    `INSERT INTO "trainer_leave_requests" (
       "gym_id", "branch_id", "staff_id", "start_date", "end_date", "reason", "status"
     )
     SELECT $1::uuid, $2::uuid, $3::uuid, $4::date, $5::date, $6, 'PENDING'::tr_leaves_status_enum
     WHERE NOT EXISTS (
       SELECT 1 FROM "trainer_leave_requests"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $3::uuid
         AND "start_date" = $4::date AND "end_date" = $5::date AND "deleted_at" IS NULL
     )`,
    [input.gymId, input.branchId, input.staffId, input.startDate, input.endDate, input.reason],
  );
}
