// RESPONSIBILITY: Additive forward migration adding description, minor-unit thresholds, assigned branches, CHECKs, and GIN/lookup indexes to coupons (Rules 24, 39A, 60, 100, 109).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766478720000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminBillingCouponsAddMetadataAndScopeColumns1766481180000
  implements MigrationInterface
{
  name = 'AdminBillingCouponsAddMetadataAndScopeColumns1766481180000';

  /** Adds coupon metadata/threshold/scope columns, CHECK constraints, and scoped indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "coupons"
        ADD COLUMN IF NOT EXISTS "description" varchar(300) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "min_order_amount_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "max_discount_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "assigned_branch_ids" jsonb NOT NULL DEFAULT '["all"]'::jsonb
    `);

    await queryRunner.query(`
      ALTER TABLE "coupons"
        ADD CONSTRAINT "CHK_coupons_order_disc_nn" CHECK (
          "min_order_amount_minor" >= 0 AND "max_discount_minor" >= 0
        ),
        ADD CONSTRAINT "CHK_coupons_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$'),
        ADD CONSTRAINT "CHK_coupons_branches_arr" CHECK (
          jsonb_typeof("assigned_branch_ids") = 'array' AND jsonb_array_length("assigned_branch_ids") >= 1
        )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_coupons_gym_status_dates" ON "coupons" ("gym_id", "status", "valid_until_date", "valid_from_date") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_coupons_branches_gin" ON "coupons" USING gin ("assigned_branch_ids")`,
    );
  }

  /** Reverts additive columns, CHECK constraints, and indexes cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_coupons_branches_gin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_coupons_gym_status_dates"`);

    await queryRunner.query(`
      ALTER TABLE "coupons"
        DROP CONSTRAINT IF EXISTS "CHK_coupons_branches_arr",
        DROP CONSTRAINT IF EXISTS "CHK_coupons_currency_iso",
        DROP CONSTRAINT IF EXISTS "CHK_coupons_order_disc_nn"
    `);

    await queryRunner.query(`
      ALTER TABLE "coupons"
        DROP COLUMN IF EXISTS "assigned_branch_ids",
        DROP COLUMN IF EXISTS "max_discount_minor",
        DROP COLUMN IF EXISTS "min_order_amount_minor",
        DROP COLUMN IF EXISTS "description"
    `);
  }
}
