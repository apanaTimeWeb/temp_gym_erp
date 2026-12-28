// RESPONSIBILITY: Forward migration adding status, reward enums, phone, expiry, plan, audit cols, checks & indexes to TENANT_DB.referrals (Rules 24A, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> ADDITIVE / REVERSIBLE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE (drops added columns/indexes/enums safely on down). */
export class ManagerReferralsAddStatusRewardAndAuditColumns1766482860000 implements MigrationInterface {
  name = 'ManagerReferralsAddStatusRewardAndAuditColumns1766482860000';

  /** Adds referral lifecycle enums, columns, integrity checks, and scoped indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "referrals_status_enum" AS ENUM ('PENDING', 'JOINED', 'REJECTED');
    `);
    await queryRunner.query(`
      CREATE TYPE "referrals_reward_status_enum" AS ENUM ('PENDING', 'CLAIMED', 'NOT_APPLICABLE');
    `);
    await queryRunner.query(`
      CREATE TYPE "referrals_reward_type_enum" AS ENUM ('CASH', 'DISCOUNT', 'CREDIT');
    `);
    await queryRunner.query(`
      ALTER TABLE "referrals"
        ADD COLUMN "referee_phone" varchar(20) NOT NULL DEFAULT '',
        ADD COLUMN "status" "referrals_status_enum" NOT NULL DEFAULT 'PENDING',
        ADD COLUMN "reward_status" "referrals_reward_status_enum" NOT NULL DEFAULT 'NOT_APPLICABLE',
        ADD COLUMN "reward_type" "referrals_reward_type_enum" NOT NULL DEFAULT 'CASH',
        ADD COLUMN "reward_expiry_date" date NULL,
        ADD COLUMN "plan_joined" varchar(120) NULL,
        ADD COLUMN "claimed_at" timestamptz NULL,
        ADD COLUMN "claimed_by_id" uuid NULL,
        ADD COLUMN "created_by_id" uuid NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "referrals"
        ADD CONSTRAINT "CHK_referrals_currency_iso3"
          CHECK (char_length("currency") = 3 AND "currency" = upper("currency")),
        ADD CONSTRAINT "CHK_referrals_claimed_state"
          CHECK (
            ("reward_status" = 'CLAIMED' AND "claimed_at" IS NOT NULL)
            OR ("reward_status" <> 'CLAIMED' AND "claimed_at" IS NULL)
          )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_referrals_gym_br_status"
        ON "referrals" ("gym_id", "branch_id", "status")
        WHERE "deleted_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_referrals_gym_br_rwd_st"
        ON "referrals" ("gym_id", "branch_id", "reward_status")
        WHERE "deleted_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_referrals_gym_referrer"
        ON "referrals" ("gym_id", "referrer_member_id")
        WHERE "deleted_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_referrals_active_br_phone"
        ON "referrals" ("gym_id", "branch_id", "referee_phone")
        WHERE "deleted_at" IS NULL AND "status" = 'PENDING' AND "referee_phone" <> ''
    `);
  }

  /** Reverts added indexes, constraints, columns, and enum types cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_referrals_active_br_phone"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_referrals_gym_referrer"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_referrals_gym_br_rwd_st"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_referrals_gym_br_status"`);
    await queryRunner.query(`
      ALTER TABLE "referrals"
        DROP CONSTRAINT IF EXISTS "CHK_referrals_claimed_state",
        DROP CONSTRAINT IF EXISTS "CHK_referrals_currency_iso3",
        DROP COLUMN IF EXISTS "created_by_id",
        DROP COLUMN IF EXISTS "claimed_by_id",
        DROP COLUMN IF EXISTS "claimed_at",
        DROP COLUMN IF EXISTS "plan_joined",
        DROP COLUMN IF EXISTS "reward_expiry_date",
        DROP COLUMN IF EXISTS "reward_type",
        DROP COLUMN IF EXISTS "reward_status",
        DROP COLUMN IF EXISTS "status",
        DROP COLUMN IF EXISTS "referee_phone"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "referrals_reward_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "referrals_reward_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "referrals_status_enum"`);
  }
}
