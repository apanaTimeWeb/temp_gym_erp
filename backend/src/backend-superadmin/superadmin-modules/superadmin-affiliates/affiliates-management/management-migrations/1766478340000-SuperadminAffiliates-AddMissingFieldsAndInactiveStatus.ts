// RESPONSIBILITY: Forward additive migration adding INACTIVE enum value, minor-unit metrics, and encrypted payout column to platform_affiliates (Rules 24, 53, 60, 100, 122).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive schema upgrade (never rewrites applied 1766477500000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE (enum value addition retained on down per PostgreSQL rules). */
export class SuperadminAffiliatesAddMissingFieldsAndInactiveStatus1766478340000 implements MigrationInterface {
  name = 'SuperadminAffiliatesAddMissingFieldsAndInactiveStatus1766478340000';

  /** Adds INACTIVE status value, typed metric/minor-unit columns, encrypted payout field, and query indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "plat_aff_status_enum" ADD VALUE IF NOT EXISTS 'INACTIVE'`);
    await queryRunner.query(`
      ALTER TABLE "platform_affiliates"
        ADD COLUMN IF NOT EXISTS "phone" varchar(24) NULL,
        ADD COLUMN IF NOT EXISTS "currency" varchar(3) NOT NULL DEFAULT 'INR',
        ADD COLUMN IF NOT EXISTS "total_referred" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "referral_count" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "commission_earned_minor" bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "pending_payout_minor" bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "payout_details_encrypted" text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_affiliates"
        ADD CONSTRAINT "CHK_plat_aff_currency_len" CHECK (char_length("currency") = 3),
        ADD CONSTRAINT "CHK_plat_aff_total_ref_nn" CHECK ("total_referred" >= 0),
        ADD CONSTRAINT "CHK_plat_aff_ref_cnt_nn" CHECK ("referral_count" >= 0),
        ADD CONSTRAINT "CHK_plat_aff_comm_earn_nn" CHECK ("commission_earned_minor" >= 0),
        ADD CONSTRAINT "CHK_plat_aff_pend_pay_nn" CHECK ("pending_payout_minor" >= 0)
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_plat_aff_email_active" ON "platform_affiliates" (lower("email")) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_plat_aff_status_created" ON "platform_affiliates" ("status", "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops added indexes, checks, and columns cleanly (PostgreSQL cannot safely remove enum labels in place). */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_aff_status_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_plat_aff_email_active"`);
    await queryRunner.query(`
      ALTER TABLE "platform_affiliates"
        DROP CONSTRAINT IF EXISTS "CHK_plat_aff_pend_pay_nn",
        DROP CONSTRAINT IF EXISTS "CHK_plat_aff_comm_earn_nn",
        DROP CONSTRAINT IF EXISTS "CHK_plat_aff_ref_cnt_nn",
        DROP CONSTRAINT IF EXISTS "CHK_plat_aff_total_ref_nn",
        DROP CONSTRAINT IF EXISTS "CHK_plat_aff_currency_len",
        DROP COLUMN IF EXISTS "payout_details_encrypted",
        DROP COLUMN IF EXISTS "pending_payout_minor",
        DROP COLUMN IF EXISTS "commission_earned_minor",
        DROP COLUMN IF EXISTS "referral_count",
        DROP COLUMN IF EXISTS "total_referred",
        DROP COLUMN IF EXISTS "currency",
        DROP COLUMN IF EXISTS "phone"
    `);
  }
}
