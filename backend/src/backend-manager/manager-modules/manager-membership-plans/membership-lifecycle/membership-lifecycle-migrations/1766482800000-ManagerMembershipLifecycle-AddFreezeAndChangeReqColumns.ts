// RESPONSIBILITY: Extends owned member_subscriptions and membership_change_requests tables with freeze bounds, actor refs, nullable subscription_id, and indexes (Rules 24, 39B, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerMembershipLifecycleAddFreezeAndChangeReqColumns1766482800000
  implements MigrationInterface
{
  name = 'ManagerMembershipLifecycleAddFreezeAndChangeReqColumns1766482800000';

  /** Adds freeze window + actor columns on member_subscriptions and nullable subscription_id + actor on membership_change_requests. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "member_subscriptions"
        ADD COLUMN IF NOT EXISTS "freeze_from" date NULL,
        ADD COLUMN IF NOT EXISTS "freeze_until" date NULL,
        ADD COLUMN IF NOT EXISTS "actor_id" uuid NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "member_subscriptions"
        ADD CONSTRAINT "CHK_mem_subs_freeze_range"
        CHECK ("freeze_until" IS NULL OR "freeze_from" IS NULL OR "freeze_until" >= "freeze_from")
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_mem_subs_gym_br_end" ON "member_subscriptions" ("gym_id", "branch_id", "end_date")`,
    );

    await queryRunner.query(`
      ALTER TABLE "membership_change_requests"
        ALTER COLUMN "subscription_id" DROP NOT NULL,
        ADD COLUMN IF NOT EXISTS "requested_by_id" uuid NULL
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_mem_chg_req_gym_br_stat" ON "membership_change_requests" ("gym_id", "branch_id", "status")`,
    );
  }

  /** Reverts added indexes, CHECK constraint, and columns safely (leaves nullable subscription_id if null rows exist). */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_mem_chg_req_gym_br_stat"`);
    await queryRunner.query(`
      ALTER TABLE "membership_change_requests"
        DROP COLUMN IF EXISTS "requested_by_id"
    `);

    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_mem_subs_gym_br_end"`);
    await queryRunner.query(
      `ALTER TABLE "member_subscriptions" DROP CONSTRAINT IF EXISTS "CHK_mem_subs_freeze_range"`,
    );
    await queryRunner.query(`
      ALTER TABLE "member_subscriptions"
        DROP COLUMN IF EXISTS "actor_id",
        DROP COLUMN IF EXISTS "freeze_until",
        DROP COLUMN IF EXISTS "freeze_from"
    `);
  }
}
