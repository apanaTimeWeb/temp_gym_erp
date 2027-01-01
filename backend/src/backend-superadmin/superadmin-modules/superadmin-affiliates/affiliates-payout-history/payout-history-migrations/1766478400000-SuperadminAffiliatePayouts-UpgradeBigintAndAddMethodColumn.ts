// RESPONSIBILITY: Forward additive migration upgrading amount_minor to BIGINT and adding payout method enum/column, currency check, and query indexes (Rules 24, 60, 100, 122).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible schema upgrade (never rewrites applied 1766477560000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE (down() casts amount_minor back to integer when values fit int4). */
export class SuperadminAffiliatePayoutsUpgradeBigintAndAddMethodColumn1766478400000 implements MigrationInterface {
  name = 'SuperadminAffiliatePayoutsUpgradeBigintAndAddMethodColumn1766478400000';

  /** Widens amount_minor to BIGINT, adds method column/enum, currency length check, and ledger query indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'plat_aff_pay_method_enum') THEN
          CREATE TYPE "plat_aff_pay_method_enum" AS ENUM ('BANK_TRANSFER', 'PAYPAL');
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_affiliate_payouts"
        ALTER COLUMN "amount_minor" TYPE bigint,
        ADD COLUMN IF NOT EXISTS "method" "plat_aff_pay_method_enum" NOT NULL DEFAULT 'BANK_TRANSFER'
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_affiliate_payouts"
        ADD CONSTRAINT "CHK_plat_aff_pay_curr_len" CHECK (char_length("currency") = 3)
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_plat_aff_pay_status_paid" ON "platform_affiliate_payouts" ("status", "paid_at" DESC, "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_plat_aff_pay_ref_active" ON "platform_affiliate_payouts" (lower("reference_code")) WHERE "deleted_at" IS NULL AND "reference_code" IS NOT NULL`,
    );
  }

  /** Reverts indexes, check constraint, method column/enum, and amount_minor column type safely. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_aff_pay_ref_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_aff_pay_status_paid"`);
    await queryRunner.query(`
      ALTER TABLE "platform_affiliate_payouts"
        DROP CONSTRAINT IF EXISTS "CHK_plat_aff_pay_curr_len",
        DROP COLUMN IF EXISTS "method",
        ALTER COLUMN "amount_minor" TYPE integer
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_aff_pay_method_enum"`);
  }
}
