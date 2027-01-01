// RESPONSIBILITY: Forward additive migration adding target_gym_ids, sent_at, and audience columns to MASTER_DB.platform_broadcasts (Rules 24, 60, 100, 122).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive upgrade (never rewrites applied 1766477620000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBroadcastsAddCampaignMetadataColumns1766478640000 implements MigrationInterface {
  name = 'SuperadminBroadcastsAddCampaignMetadataColumns1766478640000';

  /** Adds campaign audience enum, JSONB target list, sent_at timestamp, check constraint, and active list index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_bcast_audience_enum" AS ENUM ('ALL_TENANTS', 'PRO_ONLY', 'SUSPENDED_ONLY')`,
    );
    await queryRunner.query(`
      ALTER TABLE "platform_broadcasts"
        ADD COLUMN IF NOT EXISTS "target_gym_ids" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS "sent_at" timestamptz NULL,
        ADD COLUMN IF NOT EXISTS "audience" "plat_bcast_audience_enum" NOT NULL DEFAULT 'ALL_TENANTS'
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_broadcasts"
        ADD CONSTRAINT "CHK_plat_bcast_targets_arr" CHECK (jsonb_typeof("target_gym_ids") = 'array')
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_plat_bcast_status_cr" ON "platform_broadcasts" ("status", "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops added index, constraint, columns, and audience enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_bcast_status_cr"`);
    await queryRunner.query(`
      ALTER TABLE "platform_broadcasts"
        DROP CONSTRAINT IF EXISTS "CHK_plat_bcast_targets_arr",
        DROP COLUMN IF EXISTS "audience",
        DROP COLUMN IF EXISTS "sent_at",
        DROP COLUMN IF EXISTS "target_gym_ids"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_bcast_audience_enum"`);
  }
}
