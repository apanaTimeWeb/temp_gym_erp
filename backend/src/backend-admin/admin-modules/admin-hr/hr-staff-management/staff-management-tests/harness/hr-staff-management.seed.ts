// RESPONSIBILITY: Idempotent disposable-DB seed helper for HR staff integration checks (zero prod fake data).
// FLOW: Local PG test -> seedHrStaffTestRows(manager, ...) -> deterministic sample staff + branch assignment.

import type { EntityManager } from 'typeorm';

export async function seedHrStaffTestRows(
  manager: EntityManager,
  gymId: string,
  branchId: string,
  staffId: string,
): Promise<void> {
  await manager.query(
    `INSERT INTO "staff" (
       "id", "gym_id", "branch_id", "primary_branch_id", "employee_code", "full_name",
       "email", "phone", "role_code", "gender", "salary_minor", "currency", "salary_type", "status", "joined_date"
     )
     VALUES ($1::uuid, $2::uuid, $3::uuid, $3::uuid, 'EMP-T01', 'Test Staff', 'staff@test.example', '9876543210', 'Manager', 'MALE', 5000000, 'INR', 'MONTHLY', 'ACTIVE', '2026-01-15')
     ON CONFLICT ("gym_id", "email") WHERE "deleted_at" IS NULL DO NOTHING`,
    [staffId, gymId, branchId],
  );
  await manager.query(
    `INSERT INTO "branch_staff" ("gym_id", "branch_id", "staff_id", "is_primary")
     VALUES ($1::uuid, $2::uuid, $3::uuid, true)
     ON CONFLICT ("branch_id", "staff_id") WHERE "deleted_at" IS NULL DO NOTHING`,
    [gymId, branchId, staffId],
  );
}
