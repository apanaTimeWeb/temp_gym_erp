// RESPONSIBILITY: Forward additive migration widening price_minor to BIGINT and adding annual/setup prices, staff/storage limits, visibility, trial, and version columns to platform_saas_plans (Rules 24, 60, 100, 122).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive upgrade (never rewrites applied 1766477260000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE (BIGINT retained safely on down()). */
export class SuperadminBillingPlansAddCatalogColumns1766478580000 implements MigrationInterface {
  name = 'SuperadminBillingPlansAddCatalogColumns1766478580000';

  /** Adds full SaaS plan catalog fields matching SubscriptionPlanSchema with named check constraints. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "platform_saas_plans"
        ALTER COLUMN "price_minor" TYPE bigint,
        ADD COLUMN IF NOT EXISTS "price_annual_minor" bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "setup_fee_minor" bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "max_staff" integer NOT NULL DEFAULT 5,
        ADD COLUMN IF NOT EXISTS "db_limit_gb" numeric(10, 2) NULL,
        ADD COLUMN IF NOT EXISTS "binary_limit_gb" numeric(10, 2) NULL,
        ADD COLUMN IF NOT EXISTS "is_public" boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS "trial_days" integer NOT NULL DEFAULT 14,
        ADD COLUMN IF NOT EXISTS "version_number" integer NOT NULL DEFAULT 1
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_saas_plans"
        ADD CONSTRAINT "CHK_plat_saas_plans_ann_nn" CHECK ("price_annual_minor" >= 0),
        ADD CONSTRAINT "CHK_plat_saas_plans_setup_nn" CHECK ("setup_fee_minor" >= 0),
        ADD CONSTRAINT "CHK_plat_saas_plans_staff_pos" CHECK ("max_staff" > 0),
        ADD CONSTRAINT "CHK_plat_saas_plans_trial_nn" CHECK ("trial_days" >= 0),
        ADD CONSTRAINT "CHK_plat_saas_plans_curr_len" CHECK (char_length("currency") = 3),
        ADD CONSTRAINT "CHK_plat_saas_plans_db_nn" CHECK ("db_limit_gb" IS NULL OR "db_limit_gb" >= 0),
        ADD CONSTRAINT "CHK_plat_saas_plans_bin_nn" CHECK ("binary_limit_gb" IS NULL OR "binary_limit_gb" >= 0),
        ADD CONSTRAINT "CHK_plat_saas_plans_ver_pos" CHECK ("version_number" > 0)
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_plat_saas_plans_active_nm" ON "platform_saas_plans" ("is_active", "name" ASC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops added index, check constraints, and catalog columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_saas_plans_active_nm"`);
    await queryRunner.query(`
      ALTER TABLE "platform_saas_plans"
        DROP CONSTRAINT IF EXISTS "CHK_plat_saas_plans_ver_pos",
        DROP CONSTRAINT IF EXISTS "CHK_plat_saas_plans_bin_nn",
        DROP CONSTRAINT IF EXISTS "CHK_plat_saas_plans_db_nn",
        DROP CONSTRAINT IF EXISTS "CHK_plat_saas_plans_curr_len",
        DROP CONSTRAINT IF EXISTS "CHK_plat_saas_plans_trial_nn",
        DROP CONSTRAINT IF EXISTS "CHK_plat_saas_plans_staff_pos",
        DROP CONSTRAINT IF EXISTS "CHK_plat_saas_plans_setup_nn",
        DROP CONSTRAINT IF EXISTS "CHK_plat_saas_plans_ann_nn",
        DROP COLUMN IF EXISTS "version_number",
        DROP COLUMN IF EXISTS "trial_days",
        DROP COLUMN IF EXISTS "is_public",
        DROP COLUMN IF EXISTS "binary_limit_gb",
        DROP COLUMN IF EXISTS "db_limit_gb",
        DROP COLUMN IF EXISTS "max_staff",
        DROP COLUMN IF EXISTS "setup_fee_minor",
        DROP COLUMN IF EXISTS "price_annual_minor"
    `);
  }
}
