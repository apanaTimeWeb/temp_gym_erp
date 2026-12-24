// RESPONSIBILITY: Additive forward migration adding advance notes, payment_mode, disbursed_at, reference_code, recorder UUID, CHECKs, and lookup indexes (Rules 24, 39A, 60, 100, 109, 118).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479200000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinanceAdvancesAddAdvanceMetadataAndConstraints1766481660000
  implements MigrationInterface
{
  name = 'AdminFinanceAdvancesAddAdvanceMetadataAndConstraints1766481660000';

  /** Adds notes(500), payment_mode, disbursed_at, reference_code, recorded_by_user_id, CHECKs, and lookup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "salary_advances"
        ADD COLUMN IF NOT EXISTS "notes" varchar(500) NULL,
        ADD COLUMN IF NOT EXISTS "payment_mode" varchar(32) NULL,
        ADD COLUMN IF NOT EXISTS "disbursed_at" timestamptz NULL,
        ADD COLUMN IF NOT EXISTS "reference_code" varchar(80) NULL,
        ADD COLUMN IF NOT EXISTS "recorded_by_user_id" uuid NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "salary_advances"
        ADD CONSTRAINT "CHK_sal_adv_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$'),
        ADD CONSTRAINT "CHK_sal_adv_pay_mode" CHECK (
          "payment_mode" IS NULL OR "payment_mode" IN ('CASH', 'BANK_TRANSFER', 'UPI', 'CHEQUE', 'ONLINE_GATEWAY')
        )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_sal_adv_gym_staff_dt" ON "salary_advances" ("gym_id", "staff_id", "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_sal_adv_gym_status_dt" ON "salary_advances" ("gym_id", "status", "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_sal_adv_gym_status_dt"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_sal_adv_gym_staff_dt"`);

    await queryRunner.query(`
      ALTER TABLE "salary_advances"
        DROP CONSTRAINT IF EXISTS "CHK_sal_adv_pay_mode",
        DROP CONSTRAINT IF EXISTS "CHK_sal_adv_currency_iso"
    `);

    await queryRunner.query(`
      ALTER TABLE "salary_advances"
        DROP COLUMN IF EXISTS "recorded_by_user_id",
        DROP COLUMN IF EXISTS "reference_code",
        DROP COLUMN IF EXISTS "disbursed_at",
        DROP COLUMN IF EXISTS "payment_mode",
        DROP COLUMN IF EXISTS "notes"
    `);
  }
}
