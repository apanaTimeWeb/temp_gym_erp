// RESPONSIBILITY: Additive forward migration adding invoice/GST/coupon metadata, ISO-4217 CHECKs, unique active invoice index, and refund journal index (Rules 24, 39A, 60, 100, 109, 119).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766478960000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinancePaymentsAddInvoiceAndMetadataColumns1766481420000
  implements MigrationInterface
{
  name = 'AdminFinancePaymentsAddInvoiceAndMetadataColumns1766481420000';

  /** Adds invoice, tax-BPS, discount, coupon metadata, CHECK constraints, and scoped lookup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "payments"
        ADD COLUMN IF NOT EXISTS "invoice_number" varchar(80) NULL,
        ADD COLUMN IF NOT EXISTS "receipt_number" varchar(80) NULL,
        ADD COLUMN IF NOT EXISTS "gst_amount_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "tax_rate_bps" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "discount_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "coupon_code" varchar(40) NULL,
        ADD COLUMN IF NOT EXISTS "hsn_code" varchar(24) NULL,
        ADD COLUMN IF NOT EXISTS "notes" varchar(300) NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "payments"
        ADD CONSTRAINT "CHK_payments_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$'),
        ADD CONSTRAINT "CHK_payments_tax_meta_nn" CHECK (
          "gst_amount_minor" >= 0 AND "discount_minor" >= 0 AND "tax_rate_bps" >= 0 AND "tax_rate_bps" <= 10000
        )
    `);
    await queryRunner.query(`
      ALTER TABLE "payment_refunds"
        ADD CONSTRAINT "CHK_pay_refunds_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$')
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_payments_invoice_active" ON "payments" ("gym_id", "invoice_number") WHERE "invoice_number" IS NOT NULL AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_payments_gym_method_status" ON "payments" ("gym_id", "method", "status", "paid_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_payments_gym_member_dt" ON "payments" ("gym_id", "member_id", "created_at" DESC) WHERE "member_id" IS NOT NULL AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_pay_refunds_rev_journal" ON "payment_refunds" ("gym_id", "reversal_journal_id") WHERE "reversal_journal_id" IS NOT NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_pay_refunds_rev_journal"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payments_gym_member_dt"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payments_gym_method_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_payments_invoice_active"`);

    await queryRunner.query(`ALTER TABLE "payment_refunds" DROP CONSTRAINT IF EXISTS "CHK_pay_refunds_currency_iso"`);
    await queryRunner.query(`
      ALTER TABLE "payments"
        DROP CONSTRAINT IF EXISTS "CHK_payments_tax_meta_nn",
        DROP CONSTRAINT IF EXISTS "CHK_payments_currency_iso"
    `);

    await queryRunner.query(`
      ALTER TABLE "payments"
        DROP COLUMN IF EXISTS "notes",
        DROP COLUMN IF EXISTS "hsn_code",
        DROP COLUMN IF EXISTS "coupon_code",
        DROP COLUMN IF EXISTS "discount_minor",
        DROP COLUMN IF EXISTS "tax_rate_bps",
        DROP COLUMN IF EXISTS "gst_amount_minor",
        DROP COLUMN IF EXISTS "receipt_number",
        DROP COLUMN IF EXISTS "invoice_number"
    `);
  }
}
