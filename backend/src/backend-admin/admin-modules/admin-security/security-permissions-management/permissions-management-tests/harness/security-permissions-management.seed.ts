// RESPONSIBILITY: Idempotent disposable-DB test seed for staff permission overrides (zero prod fake users).
// FLOW: Local PG integration test -> seedStaffOverrideRows(manager, ...) -> deterministic test records.

import type { EntityManager } from 'typeorm';

/** Inserts deterministic staff permission override rows idempotently for disposable PG tests. */
export async function seedStaffOverrideRows(
  manager: EntityManager,
  gymId: string,
  branchId: string,
  staffId: string,
  actorId: string,
): Promise<void> {
  await manager.query(
    `INSERT INTO "tenant_staff_permission_overrides" (
       "gym_id", "branch_id", "staff_id", "permission_key", "is_allowed", "updated_by"
     )
     VALUES ($1::uuid, $2::uuid, $3::uuid, 'reports.export', false, $4::varchar)
     ON CONFLICT ("gym_id", "staff_id", "permission_key") WHERE "deleted_at" IS NULL DO NOTHING`,
    [gymId, branchId, staffId, actorId],
  );
}
