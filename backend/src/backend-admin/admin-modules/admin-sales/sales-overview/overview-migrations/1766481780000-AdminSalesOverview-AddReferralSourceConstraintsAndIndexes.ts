// RESPONSIBILITY: Additive forward migration adding referral_sources metadata, code/sort CHECKs, and active covering index (Rules 24, 39A, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479320000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminSalesOverviewAddReferralSourceConstraintsAndIndexes1766481780000
  implements MigrationInterface
{
  name = 'AdminSalesOverviewAddReferralSourceConstraintsAndIndexes1766481780000';

  /** Adds description, sort_order, code/sort CHECK constraints, and covering active catalog index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "referral_sources"
        ADD COLUMN IF NOT EXISTS "description" varchar(250) NULL,
        ADD COLUMN IF NOT EXISTS "sort_order" integer NOT NULL DEFAULT 0
    `);

    await queryRunner.query(`
      ALTER TABLE "referral_sources"
        ADD CONSTRAINT "CHK_ref_sources_code_fmt" CHECK ("code" ~ '^[A-Z0-9_]+$'),
        ADD CONSTRAINT "CHK_ref_sources_sort_nn" CHECK ("sort_order" >= 0)
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_ref_sources_gym_active" ON "referral_sources" ("gym_id", "is_active", "sort_order" ASC, "code" ASC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive index, CHECK constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ref_sources_gym_active"`);

    await queryRunner.query(`
      ALTER TABLE "referral_sources"
        DROP CONSTRAINT IF EXISTS "CHK_ref_sources_sort_nn",
        DROP CONSTRAINT IF EXISTS "CHK_ref_sources_code_fmt"
    `);

    await queryRunner.query(`
      ALTER TABLE "referral_sources"
        DROP COLUMN IF EXISTS "sort_order",
        DROP COLUMN IF EXISTS "description"
    `);
  }
}
