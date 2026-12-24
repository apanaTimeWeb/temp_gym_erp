// RESPONSIBILITY: Additive forward migration adding method_type enum, display columns, CHECKs, and single-default partial unique index (Rules 24, 35, 39A, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766478780000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminBillingPayMethodsAddMethodTypeAndDisplayColumns1766481240000
  implements MigrationInterface
{
  name = 'AdminBillingPayMethodsAddMethodTypeAndDisplayColumns1766481240000';

  /** Adds tokenized display metadata, PCI-safe CHECK constraints, and single-default partial unique index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "tenant_pm_type_enum" AS ENUM ('CARD', 'UPI', 'NETBANKING')`,
    );

    await queryRunner.query(`
      ALTER TABLE "tenant_payment_methods"
        ADD COLUMN IF NOT EXISTS "method_type" "tenant_pm_type_enum" NOT NULL DEFAULT 'CARD',
        ADD COLUMN IF NOT EXISTS "upi_id_masked" varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS "bank_name" varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS "expiry_month" smallint NULL,
        ADD COLUMN IF NOT EXISTS "expiry_year" smallint NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "tenant_payment_methods"
        ADD CONSTRAINT "CHK_tenant_pm_last4_fmt" CHECK ("last4" IS NULL OR "last4" ~ '^[0-9]{4}$'),
        ADD CONSTRAINT "CHK_tenant_pm_exp_month" CHECK ("expiry_month" IS NULL OR ("expiry_month" >= 1 AND "expiry_month" <= 12)),
        ADD CONSTRAINT "CHK_tenant_pm_exp_year" CHECK ("expiry_year" IS NULL OR ("expiry_year" >= 2000 AND "expiry_year" <= 2100)),
        ADD CONSTRAINT "CHK_tenant_pm_provider_nn" CHECK (char_length(btrim("provider")) >= 1),
        ADD CONSTRAINT "CHK_tenant_pm_token_nn" CHECK (char_length(btrim("gateway_token_id")) >= 1)
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_tenant_pm_default_active" ON "tenant_payment_methods" ("gym_id") WHERE "is_default" = true AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_tenant_pm_gym_default_created" ON "tenant_payment_methods" ("gym_id", "is_default" DESC, "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive columns, constraints, indexes, and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_tenant_pm_gym_default_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_tenant_pm_default_active"`);

    await queryRunner.query(`
      ALTER TABLE "tenant_payment_methods"
        DROP CONSTRAINT IF EXISTS "CHK_tenant_pm_token_nn",
        DROP CONSTRAINT IF EXISTS "CHK_tenant_pm_provider_nn",
        DROP CONSTRAINT IF EXISTS "CHK_tenant_pm_exp_year",
        DROP CONSTRAINT IF EXISTS "CHK_tenant_pm_exp_month",
        DROP CONSTRAINT IF EXISTS "CHK_tenant_pm_last4_fmt"
    `);

    await queryRunner.query(`
      ALTER TABLE "tenant_payment_methods"
        DROP COLUMN IF EXISTS "expiry_year",
        DROP COLUMN IF EXISTS "expiry_month",
        DROP COLUMN IF EXISTS "bank_name",
        DROP COLUMN IF EXISTS "upi_id_masked",
        DROP COLUMN IF EXISTS "method_type"
    `);

    await queryRunner.query(`DROP TYPE IF EXISTS "tenant_pm_type_enum"`);
  }
}
