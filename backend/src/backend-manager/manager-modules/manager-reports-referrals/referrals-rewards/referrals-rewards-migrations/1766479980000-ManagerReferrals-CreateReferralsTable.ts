// RESPONSIBILITY: Creates TENANT_DB.referrals with FKs to members and referral_sources (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerReferralsCreateReferralsTable1766479980000 implements MigrationInterface {
  name = 'ManagerReferralsCreateReferralsTable1766479980000';

  /** Creates referrals table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "referrals" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "referrer_member_id" uuid NOT NULL,
        "source_id" uuid NULL,
        "referred_name" varchar(120) NOT NULL,
        "reward_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "converted_at" timestamptz NULL,
        CONSTRAINT "PK_referrals" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_referrals_reward_nn" CHECK ("reward_minor" >= 0),
        CONSTRAINT "FK_referrals_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_referrals_members_ref_id" FOREIGN KEY ("referrer_member_id") REFERENCES "members"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_referrals_ref_src_src_id" FOREIGN KEY ("source_id") REFERENCES "referral_sources"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops referrals cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "referrals"`);
  }
}
