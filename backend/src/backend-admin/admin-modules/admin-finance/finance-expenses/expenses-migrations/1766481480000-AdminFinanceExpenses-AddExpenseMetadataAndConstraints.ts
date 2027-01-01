// RESPONSIBILITY: Additive forward migration adding expense metadata, CHECK constraints, unique active bill index, and scoped lookup indexes (Rules 24, 39A, 60, 100, 109, 118).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479020000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinanceExpensesAddExpenseMetadataAndConstraints1766481480000
  implements MigrationInterface
{
  name = 'AdminFinanceExpensesAddExpenseMetadataAndConstraints1766481480000';

  /** Adds notes, vendor, bill, receipt, payment_mode, tax_amount_minor, recorder snapshot, CHECKs, and indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "expenses"
        ADD COLUMN IF NOT EXISTS "notes" varchar(500) NULL,
        ADD COLUMN IF NOT EXISTS "vendor" varchar(160) NULL,
        ADD COLUMN IF NOT EXISTS "bill_number" varchar(80) NULL,
        ADD COLUMN IF NOT EXISTS "receipt_url" varchar(500) NULL,
        ADD COLUMN IF NOT EXISTS "payment_mode" varchar(32) NULL,
        ADD COLUMN IF NOT EXISTS "tax_amount_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "recorded_by_user_id" uuid NULL,
        ADD COLUMN IF NOT EXISTS "recorded_by_name" varchar(120) NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "expenses"
        ADD CONSTRAINT "CHK_expenses_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$'),
        ADD CONSTRAINT "CHK_expenses_tax_nn" CHECK ("tax_amount_minor" >= 0),
        ADD CONSTRAINT "CHK_expenses_pay_mode" CHECK (
          "payment_mode" IS NULL OR "payment_mode" IN ('CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE_GATEWAY')
        ),
        ADD CONSTRAINT "CHK_expenses_receipt_safe" CHECK (
          "receipt_url" IS NULL OR "receipt_url" ~ '^https?://'
        )
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_expenses_bill_active" ON "expenses" ("gym_id", "bill_number") WHERE "bill_number" IS NOT NULL AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_expenses_gym_cat_date" ON "expenses" ("gym_id", "category", "expense_date" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_expenses_gym_status_date" ON "expenses" ("gym_id", "status", "expense_date" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_expenses_gym_rec_by" ON "expenses" ("gym_id", "recorded_by_user_id") WHERE "recorded_by_user_id" IS NOT NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_expenses_gym_rec_by"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_expenses_gym_status_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_expenses_gym_cat_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_expenses_bill_active"`);

    await queryRunner.query(`
      ALTER TABLE "expenses"
        DROP CONSTRAINT IF EXISTS "CHK_expenses_receipt_safe",
        DROP CONSTRAINT IF EXISTS "CHK_expenses_pay_mode",
        DROP CONSTRAINT IF EXISTS "CHK_expenses_tax_nn",
        DROP CONSTRAINT IF EXISTS "CHK_expenses_currency_iso"
    `);

    await queryRunner.query(`
      ALTER TABLE "expenses"
        DROP COLUMN IF EXISTS "recorded_by_name",
        DROP COLUMN IF EXISTS "recorded_by_user_id",
        DROP COLUMN IF EXISTS "tax_amount_minor",
        DROP COLUMN IF EXISTS "payment_mode",
        DROP COLUMN IF EXISTS "receipt_url",
        DROP COLUMN IF EXISTS "bill_number",
        DROP COLUMN IF EXISTS "vendor",
        DROP COLUMN IF EXISTS "notes"
    `);
  }
}
