// RESPONSIBILITY: Additive forward migration adding settlement snapshot BIGINT columns, ISO-4217/month/non-neg CHECKs, and scoped lookup indexes on payouts (Rules 24, 39A, 60, 100, 109, 118).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479080000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinancePayoutsAddPayoutSettlementMetadata1766481540000
  implements MigrationInterface
{
  name = 'AdminFinancePayoutsAddPayoutSettlementMetadata1766481540000';

  /** Adds period_month, BIGINT P&L snapshot columns, approval audit columns, CHECK constraints, and indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "payouts"
        ADD COLUMN IF NOT EXISTS "period_month" varchar(7) NULL,
        ADD COLUMN IF NOT EXISTS "gross_revenue_minor" bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "staff_payroll_minor" bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "operational_expenses_minor" bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "platform_fee_minor" bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "net_profit_minor" bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "approved_by_user_id" uuid NULL,
        ADD COLUMN IF NOT EXISTS "approved_at" timestamptz NULL,
        ADD COLUMN IF NOT EXISTS "rejection_reason" varchar(300) NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "payouts"
        ADD CONSTRAINT "CHK_payouts_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$'),
        ADD CONSTRAINT "CHK_payouts_month_fmt" CHECK (
          "period_month" IS NULL OR ("period_month" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' AND left("period_month", 4) <> '0000')
        ),
        ADD CONSTRAINT "CHK_payouts_components_nn" CHECK (
          "gross_revenue_minor" >= 0
          AND "staff_payroll_minor" >= 0
          AND "operational_expenses_minor" >= 0
          AND "platform_fee_minor" >= 0
        )
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_payouts_ref_active" ON "payouts" ("gym_id", "reference_code") WHERE "reference_code" IS NOT NULL AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_payouts_gym_branch_month" ON "payouts" ("gym_id", "branch_id", "period_month") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_payouts_gym_status_month" ON "payouts" ("gym_id", "status", "period_month", "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_payouts_gym_approved_by" ON "payouts" ("gym_id", "approved_by_user_id") WHERE "approved_by_user_id" IS NOT NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payouts_gym_approved_by"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payouts_gym_status_month"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payouts_gym_branch_month"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_payouts_ref_active"`);

    await queryRunner.query(`
      ALTER TABLE "payouts"
        DROP CONSTRAINT IF EXISTS "CHK_payouts_components_nn",
        DROP CONSTRAINT IF EXISTS "CHK_payouts_month_fmt",
        DROP CONSTRAINT IF EXISTS "CHK_payouts_currency_iso"
    `);

    await queryRunner.query(`
      ALTER TABLE "payouts"
        DROP COLUMN IF EXISTS "rejection_reason",
        DROP COLUMN IF EXISTS "approved_at",
        DROP COLUMN IF EXISTS "approved_by_user_id",
        DROP COLUMN IF EXISTS "net_profit_minor",
        DROP COLUMN IF EXISTS "platform_fee_minor",
        DROP COLUMN IF EXISTS "operational_expenses_minor",
        DROP COLUMN IF EXISTS "staff_payroll_minor",
        DROP COLUMN IF EXISTS "gross_revenue_minor",
        DROP COLUMN IF EXISTS "period_month"
    `);
  }
}
