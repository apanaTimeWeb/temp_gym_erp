// RESPONSIBILITY: Additive forward migration adding tier, multi-duration minor-unit prices, features, freeze, joining fee, PT sessions, and tax_rate_bps to membership_plans (Rules 24, 39A, 60, 95, 100, 109).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766478660000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminBillingPlansAddTierPricingColumns1766481120000 implements MigrationInterface {
  name = 'AdminBillingPlansAddTierPricingColumns1766481120000';

  /** Adds tier enum, minor-unit pricing tiers, feature flags, tax BPS, CHECKs, and active tier index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "mem_plans_tier_enum" AS ENUM ('BRONZE', 'SILVER', 'GOLD')`,
    );

    await queryRunner.query(`
      ALTER TABLE "membership_plans"
        ADD COLUMN IF NOT EXISTS "tier" "mem_plans_tier_enum" NOT NULL DEFAULT 'BRONZE',
        ADD COLUMN IF NOT EXISTS "price_1_month_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "price_3_month_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "price_6_month_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "price_12_month_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "price_custom_minor" integer NULL,
        ADD COLUMN IF NOT EXISTS "features" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS "freeze_allowed" boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS "joining_fee_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "pt_sessions_included" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "tax_rate_bps" integer NOT NULL DEFAULT 0
    `);

    await queryRunner.query(`
      ALTER TABLE "membership_plans"
        ADD CONSTRAINT "CHK_mem_plans_prices_nn" CHECK (
          "price_1_month_minor" >= 0 AND "price_3_month_minor" >= 0 AND
          "price_6_month_minor" >= 0 AND "price_12_month_minor" >= 0 AND
          ("price_custom_minor" IS NULL OR "price_custom_minor" >= 0) AND
          "joining_fee_minor" >= 0
        ),
        ADD CONSTRAINT "CHK_mem_plans_pt_nn" CHECK ("pt_sessions_included" >= 0),
        ADD CONSTRAINT "CHK_mem_plans_tax_bps_range" CHECK ("tax_rate_bps" >= 0 AND "tax_rate_bps" <= 10000),
        ADD CONSTRAINT "CHK_mem_plans_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$'),
        ADD CONSTRAINT "CHK_mem_plans_features_arr" CHECK (jsonb_typeof("features") = 'array')
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_mem_plans_gym_active_tier" ON "membership_plans" ("gym_id", "is_active", "tier", "name") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive columns, CHECK constraints, index, and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_mem_plans_gym_active_tier"`);

    await queryRunner.query(`
      ALTER TABLE "membership_plans"
        DROP CONSTRAINT IF EXISTS "CHK_mem_plans_features_arr",
        DROP CONSTRAINT IF EXISTS "CHK_mem_plans_currency_iso",
        DROP CONSTRAINT IF EXISTS "CHK_mem_plans_tax_bps_range",
        DROP CONSTRAINT IF EXISTS "CHK_mem_plans_pt_nn",
        DROP CONSTRAINT IF EXISTS "CHK_mem_plans_prices_nn"
    `);

    await queryRunner.query(`
      ALTER TABLE "membership_plans"
        DROP COLUMN IF EXISTS "tax_rate_bps",
        DROP COLUMN IF EXISTS "pt_sessions_included",
        DROP COLUMN IF EXISTS "joining_fee_minor",
        DROP COLUMN IF EXISTS "freeze_allowed",
        DROP COLUMN IF EXISTS "features",
        DROP COLUMN IF EXISTS "price_custom_minor",
        DROP COLUMN IF EXISTS "price_12_month_minor",
        DROP COLUMN IF EXISTS "price_6_month_minor",
        DROP COLUMN IF EXISTS "price_3_month_minor",
        DROP COLUMN IF EXISTS "price_1_month_minor",
        DROP COLUMN IF EXISTS "tier"
    `);

    await queryRunner.query(`DROP TYPE IF EXISTS "mem_plans_tier_enum"`);
  }
}
