// RESPONSIBILITY: Additive forward migration adding payroll metadata, balance math CHECK, ISO-4217/month/payment-mode CHECKs, and lookup indexes (Rules 24, 39A, 60, 100, 109, 118).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479140000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinancePayrollAddPayrollMetadataAndConstraints1766481600000
  implements MigrationInterface
{
  name = 'AdminFinancePayrollAddPayrollMetadataAndConstraints1766481600000';

  /** Adds paid_at, payment_mode, notes, reference_code, balance invariant CHECK, and scoped indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "payrolls"
        ADD COLUMN IF NOT EXISTS "paid_at" timestamptz NULL,
        ADD COLUMN IF NOT EXISTS "payment_mode" varchar(32) NULL,
        ADD COLUMN IF NOT EXISTS "notes" varchar(300) NULL,
        ADD COLUMN IF NOT EXISTS "reference_code" varchar(80) NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "payrolls"
        ADD CONSTRAINT "CHK_payrolls_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$'),
        ADD CONSTRAINT "CHK_payrolls_month_strict" CHECK (
          left("period_month", 4) <> '0000' AND right("period_month", 2) BETWEEN '01' AND '12'
        ),
        ADD CONSTRAINT "CHK_payrolls_balance_math" CHECK (
          "paid_minor" <= "total_minor" AND "pending_minor" = ("total_minor" - "paid_minor")
        ),
        ADD CONSTRAINT "CHK_payrolls_pay_mode" CHECK (
          "payment_mode" IS NULL OR "payment_mode" IN ('CASH', 'BANK_TRANSFER', 'UPI', 'CHEQUE', 'ONLINE_GATEWAY')
        )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_payrolls_gym_month_status" ON "payrolls" ("gym_id", "period_month", "status") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_payrolls_gym_branch_month" ON "payrolls" ("gym_id", "branch_id", "period_month") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payrolls_gym_branch_month"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payrolls_gym_month_status"`);

    await queryRunner.query(`
      ALTER TABLE "payrolls"
        DROP CONSTRAINT IF EXISTS "CHK_payrolls_pay_mode",
        DROP CONSTRAINT IF EXISTS "CHK_payrolls_balance_math",
        DROP CONSTRAINT IF EXISTS "CHK_payrolls_month_strict",
        DROP CONSTRAINT IF EXISTS "CHK_payrolls_currency_iso"
    `);

    await queryRunner.query(`
      ALTER TABLE "payrolls"
        DROP COLUMN IF EXISTS "reference_code",
        DROP COLUMN IF EXISTS "notes",
        DROP COLUMN IF EXISTS "payment_mode",
        DROP COLUMN IF EXISTS "paid_at"
    `);
  }
}
