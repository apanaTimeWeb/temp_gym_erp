// RESPONSIBILITY: Additive forward migration adding staff_dues metadata, overpayment balance CHECK, ISO-4217/payment-mode CHECKs, and FIFO covering index (Rules 24, 39A, 60, 100, 109, 118).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479260000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinanceStaffDuesAddDueMetadataAndConstraints1766481720000
  implements MigrationInterface
{
  name = 'AdminFinanceStaffDuesAddDueMetadataAndConstraints1766481720000';

  /** Adds notes(500), payment_mode, last_paid_at, reference_code, recorded_by_user_id, CHECKs, and FIFO partial index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "staff_dues"
        ADD COLUMN IF NOT EXISTS "notes" varchar(500) NULL,
        ADD COLUMN IF NOT EXISTS "payment_mode" varchar(32) NULL,
        ADD COLUMN IF NOT EXISTS "last_paid_at" timestamptz NULL,
        ADD COLUMN IF NOT EXISTS "reference_code" varchar(80) NULL,
        ADD COLUMN IF NOT EXISTS "recorded_by_user_id" uuid NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "staff_dues"
        ADD CONSTRAINT "CHK_staff_dues_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$'),
        ADD CONSTRAINT "CHK_staff_dues_balance_math" CHECK ("settled_minor" <= "due_minor"),
        ADD CONSTRAINT "CHK_staff_dues_pay_mode" CHECK (
          "payment_mode" IS NULL OR "payment_mode" IN ('CASH', 'BANK_TRANSFER', 'UPI', 'CHEQUE', 'ONLINE_GATEWAY')
        )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_staff_dues_gym_staff_open" ON "staff_dues" ("gym_id", "staff_id", "currency", "created_at" ASC) WHERE "status" <> 'SETTLED' AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_staff_dues_gym_status_dt" ON "staff_dues" ("gym_id", "status", "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_staff_dues_gym_status_dt"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_staff_dues_gym_staff_open"`);

    await queryRunner.query(`
      ALTER TABLE "staff_dues"
        DROP CONSTRAINT IF EXISTS "CHK_staff_dues_pay_mode",
        DROP CONSTRAINT IF EXISTS "CHK_staff_dues_balance_math",
        DROP CONSTRAINT IF EXISTS "CHK_staff_dues_currency_iso"
    `);

    await queryRunner.query(`
      ALTER TABLE "staff_dues"
        DROP COLUMN IF EXISTS "recorded_by_user_id",
        DROP COLUMN IF EXISTS "reference_code",
        DROP COLUMN IF EXISTS "last_paid_at",
        DROP COLUMN IF EXISTS "payment_mode",
        DROP COLUMN IF EXISTS "notes"
    `);
  }
}
