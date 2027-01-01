// RESPONSIBILITY: Extends TENANT_DB.grievances with category, member_name, resolution fields, RESOLVING status, and query indexes (Rules 24, 39B, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE for enum type, columns, and indexes.
 * Note: PostgreSQL does not support removing a single enum value in-place; down() drops added indexes, columns,
 * and grievances_category_enum cleanly while retaining the 'RESOLVING' status label safely.
 */
export class ManagerGrievancesAddCategoryMemberNameAndResolution1766482560000
  implements MigrationInterface
{
  name = 'ManagerGrievancesAddCategoryMemberNameAndResolution1766482560000';

  /** Adds RESOLVING status label, category enum, member_name/category/resolution columns, and scoped indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "grievances_status_enum" ADD VALUE IF NOT EXISTS 'RESOLVING'`,
    );

    await queryRunner.query(
      `CREATE TYPE "grievances_category_enum" AS ENUM ('HYGIENE', 'STAFF_BEHAVIOUR', 'EQUIPMENT', 'OTHER')`,
    );

    await queryRunner.query(`
      ALTER TABLE "grievances"
        ADD COLUMN IF NOT EXISTS "member_name" varchar(120) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "category" "grievances_category_enum" NOT NULL DEFAULT 'OTHER',
        ADD COLUMN IF NOT EXISTS "resolution_note" text NULL,
        ADD COLUMN IF NOT EXISTS "resolved_by_id" uuid NULL
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_grievances_gym_br_status" ON "grievances" ("gym_id", "branch_id", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_grievances_gym_br_created" ON "grievances" ("gym_id", "branch_id", "created_at")`,
    );
  }

  /** Reverts added indexes, columns, and category enum (PostgreSQL retains RESOLVING status label safely). */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_grievances_gym_br_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_grievances_gym_br_status"`);
    await queryRunner.query(`
      ALTER TABLE "grievances"
        DROP COLUMN IF EXISTS "resolved_by_id",
        DROP COLUMN IF EXISTS "resolution_note",
        DROP COLUMN IF EXISTS "category",
        DROP COLUMN IF EXISTS "member_name"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "grievances_category_enum"`);
  }
}
