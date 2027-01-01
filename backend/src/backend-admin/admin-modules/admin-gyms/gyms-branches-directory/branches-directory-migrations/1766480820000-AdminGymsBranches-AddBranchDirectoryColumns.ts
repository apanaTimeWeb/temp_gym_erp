// RESPONSIBILITY: Adds nullable UI-contract columns (gst_number, opening_time, closing_time, max_capacity) and lookup index to TENANT_DB.branches (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * Adds four nullable directory columns plus explicit <= 63-byte CHECK/IDX constraints.
 * Backward compatible with existing rows (no NOT NULL added without default).
 */
export class AdminGymsBranchesAddBranchDirectoryColumns1766480820000 implements MigrationInterface {
  name = 'AdminGymsBranchesAddBranchDirectoryColumns1766480820000';

  /** Adds directory metadata columns, checks, and active gym lookup index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "branches" ADD COLUMN "gst_number" varchar(20) NULL`);
    await queryRunner.query(`ALTER TABLE "branches" ADD COLUMN "opening_time" varchar(5) NULL`);
    await queryRunner.query(`ALTER TABLE "branches" ADD COLUMN "closing_time" varchar(5) NULL`);
    await queryRunner.query(`ALTER TABLE "branches" ADD COLUMN "max_capacity" integer NULL`);
    await queryRunner.query(
      `ALTER TABLE "branches" ADD CONSTRAINT "CHK_branches_max_cap_nn" CHECK ("max_capacity" IS NULL OR "max_capacity" >= 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "branches" ADD CONSTRAINT "CHK_branches_open_time_fmt" CHECK ("opening_time" IS NULL OR "opening_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')`,
    );
    await queryRunner.query(
      `ALTER TABLE "branches" ADD CONSTRAINT "CHK_branches_close_time_fmt" CHECK ("closing_time" IS NULL OR "closing_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_branches_gym_active" ON "branches" ("gym_id", "is_active") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive index, constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_branches_gym_active"`);
    await queryRunner.query(
      `ALTER TABLE "branches" DROP CONSTRAINT IF EXISTS "CHK_branches_close_time_fmt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "branches" DROP CONSTRAINT IF EXISTS "CHK_branches_open_time_fmt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "branches" DROP CONSTRAINT IF EXISTS "CHK_branches_max_cap_nn"`,
    );
    await queryRunner.query(`ALTER TABLE "branches" DROP COLUMN IF EXISTS "max_capacity"`);
    await queryRunner.query(`ALTER TABLE "branches" DROP COLUMN IF EXISTS "closing_time"`);
    await queryRunner.query(`ALTER TABLE "branches" DROP COLUMN IF EXISTS "opening_time"`);
    await queryRunner.query(`ALTER TABLE "branches" DROP COLUMN IF EXISTS "gst_number"`);
  }
}
