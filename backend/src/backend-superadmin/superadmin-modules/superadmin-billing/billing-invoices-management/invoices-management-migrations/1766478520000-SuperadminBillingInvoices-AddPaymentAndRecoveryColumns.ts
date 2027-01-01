// RESPONSIBILITY: Forward additive migration adding FAILED status, invoice_type, payment metadata, BIGINT minor units, and recovery columns to platform_saas_invoices (Rules 24, 60, 100, 122).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive upgrade (never rewrites applied 1766477320000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE (PostgreSQL retains added enum label on down; BIGINT stays non-lossy). */
export class SuperadminBillingInvoicesAddPaymentAndRecoveryColumns1766478520000 implements MigrationInterface {
  name = 'SuperadminBillingInvoicesAddPaymentAndRecoveryColumns1766478520000';

  /** Widens monetary columns to BIGINT and adds invoice type, manual payment metadata, PDF key, and recovery columns. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "plat_saas_inv_status_enum" ADD VALUE IF NOT EXISTS 'FAILED'`,
    );
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'plat_saas_inv_type_enum') THEN
          CREATE TYPE "plat_saas_inv_type_enum" AS ENUM ('RECURRING', 'ONE_TIME', 'SETUP_FEE');
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_saas_invoices"
        ALTER COLUMN "subtotal_minor" TYPE bigint,
        ALTER COLUMN "discount_minor" TYPE bigint,
        ALTER COLUMN "tax_minor" TYPE bigint,
        ALTER COLUMN "total_minor" TYPE bigint,
        ADD COLUMN IF NOT EXISTS "invoice_type" "plat_saas_inv_type_enum" NOT NULL DEFAULT 'RECURRING',
        ADD COLUMN IF NOT EXISTS "plan_name" varchar(100) NULL,
        ADD COLUMN IF NOT EXISTS "payment_method" varchar(40) NULL,
        ADD COLUMN IF NOT EXISTS "reference_number" varchar(100) NULL,
        ADD COLUMN IF NOT EXISTS "notes" varchar(500) NULL,
        ADD COLUMN IF NOT EXISTS "issued_at" timestamptz NULL,
        ADD COLUMN IF NOT EXISTS "pdf_object_key" varchar(512) NULL,
        ADD COLUMN IF NOT EXISTS "recovery_attempts" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "next_retry_at" timestamptz NULL,
        ADD COLUMN IF NOT EXISTS "failure_reason" varchar(255) NULL
    `);
    await queryRunner.query(
      `UPDATE "platform_saas_invoices" SET "issued_at" = "created_at" WHERE "issued_at" IS NULL`,
    );
    await queryRunner.query(`
      ALTER TABLE "platform_saas_invoices"
        ADD CONSTRAINT "CHK_plat_saas_inv_curr_len" CHECK (char_length("currency") = 3),
        ADD CONSTRAINT "CHK_plat_saas_inv_rec_att_nn" CHECK ("recovery_attempts" >= 0)
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_plat_saas_inv_status_iss" ON "platform_saas_invoices" ("status", "issued_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_plat_saas_inv_due_unpaid" ON "platform_saas_invoices" ("due_at" ASC) WHERE "deleted_at" IS NULL AND "status" IN ('ISSUED', 'OVERDUE')`,
    );
  }

  /** Drops added indexes, constraints, columns, and invoice_type enum (preserves BIGINT and FAILED enum safely). */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_saas_inv_due_unpaid"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_saas_inv_status_iss"`);
    await queryRunner.query(`
      ALTER TABLE "platform_saas_invoices"
        DROP CONSTRAINT IF EXISTS "CHK_plat_saas_inv_rec_att_nn",
        DROP CONSTRAINT IF EXISTS "CHK_plat_saas_inv_curr_len",
        DROP COLUMN IF EXISTS "failure_reason",
        DROP COLUMN IF EXISTS "next_retry_at",
        DROP COLUMN IF EXISTS "recovery_attempts",
        DROP COLUMN IF EXISTS "pdf_object_key",
        DROP COLUMN IF EXISTS "issued_at",
        DROP COLUMN IF EXISTS "notes",
        DROP COLUMN IF EXISTS "reference_number",
        DROP COLUMN IF EXISTS "payment_method",
        DROP COLUMN IF EXISTS "plan_name",
        DROP COLUMN IF EXISTS "invoice_type"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_saas_inv_type_enum"`);
  }
}
