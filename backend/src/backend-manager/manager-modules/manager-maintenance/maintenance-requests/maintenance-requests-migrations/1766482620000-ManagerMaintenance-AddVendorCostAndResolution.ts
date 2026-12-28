// RESPONSIBILITY: Extends TENANT_DB.maintenance_requests with vendor, minor-unit cost, currency, resolution fields, RESOLVED status, and indexes (Rules 24, 39B, 60, 95, 100, 109).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE for columns, constraint, and indexes.
 * Note: PostgreSQL does not support removing a single enum value in-place; down() drops added indexes,
 * CHECK constraint, and columns cleanly while retaining the 'RESOLVED' status label safely.
 */
export class ManagerMaintenanceAddVendorCostAndResolution1766482620000
  implements MigrationInterface
{
  name = 'ManagerMaintenanceAddVendorCostAndResolution1766482620000';

  /** Adds RESOLVED enum label, vendor/cost/currency/resolution columns, non-negative CHECK, and scoped indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "maint_req_status_enum" ADD VALUE IF NOT EXISTS 'RESOLVED'`,
    );

    await queryRunner.query(`
      ALTER TABLE "maintenance_requests"
        ADD COLUMN IF NOT EXISTS "assigned_vendor" varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS "estimated_cost_minor" bigint NULL,
        ADD COLUMN IF NOT EXISTS "currency" char(3) NOT NULL DEFAULT 'INR',
        ADD COLUMN IF NOT EXISTS "resolved_by_id" uuid NULL,
        ADD COLUMN IF NOT EXISTS "resolved_at" timestamptz NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "maintenance_requests"
        ADD CONSTRAINT "CHK_maint_req_est_cost_nonneg"
        CHECK ("estimated_cost_minor" IS NULL OR "estimated_cost_minor" >= 0)
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_maint_req_gym_br_status" ON "maintenance_requests" ("gym_id", "branch_id", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_maint_req_gym_br_created" ON "maintenance_requests" ("gym_id", "branch_id", "created_at")`,
    );
  }

  /** Reverts added indexes, CHECK constraint, and columns (PostgreSQL retains RESOLVED status label safely). */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_maint_req_gym_br_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_maint_req_gym_br_status"`);
    await queryRunner.query(
      `ALTER TABLE "maintenance_requests" DROP CONSTRAINT IF EXISTS "CHK_maint_req_est_cost_nonneg"`,
    );
    await queryRunner.query(`
      ALTER TABLE "maintenance_requests"
        DROP COLUMN IF EXISTS "resolved_at",
        DROP COLUMN IF EXISTS "resolved_by_id",
        DROP COLUMN IF EXISTS "currency",
        DROP COLUMN IF EXISTS "estimated_cost_minor",
        DROP COLUMN IF EXISTS "assigned_vendor"
    `);
  }
}
