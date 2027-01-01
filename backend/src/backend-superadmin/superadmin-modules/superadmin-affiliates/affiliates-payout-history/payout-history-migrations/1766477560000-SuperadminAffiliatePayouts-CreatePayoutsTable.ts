// RESPONSIBILITY: Creates MASTER_DB.platform_affiliate_payouts with FK to platform_affiliates (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminAffiliatePayoutsCreatePayoutsTable1766477560000 implements MigrationInterface {
  name = 'SuperadminAffiliatePayoutsCreatePayoutsTable1766477560000';

  /** Creates platform_affiliate_payouts table with positive amount check. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_aff_pay_status_enum" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'FAILED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_affiliate_payouts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "affiliate_id" uuid NOT NULL,
        "amount_minor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "status" "plat_aff_pay_status_enum" NOT NULL DEFAULT 'PENDING',
        "reference_code" varchar(80) NULL,
        "paid_at" timestamptz NULL,
        CONSTRAINT "PK_platform_affiliate_payouts" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_aff_pay_amt_pos" CHECK ("amount_minor" > 0),
        CONSTRAINT "FK_plat_aff_pay_aff_aff_id" FOREIGN KEY ("affiliate_id") REFERENCES "platform_affiliates"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_aff_pay_aff_status" ON "platform_affiliate_payouts" ("affiliate_id", "status")`,
    );
  }

  /** Drops platform_affiliate_payouts table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_affiliate_payouts"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_aff_pay_status_enum"`);
  }
}
