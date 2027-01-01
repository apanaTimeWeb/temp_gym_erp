// RESPONSIBILITY: Forward additive migration aligning plat_msg enums and adding subject & scheduled_at to MASTER_DB.platform_messages (Rules 24, 60, 95, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive upgrade (never rewrites applied 1766477680000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE (PostgreSQL enum values retained safely on down()). */
export class SuperadminMessagesAddChannelStatusAndSubjectColumns1766478700000 implements MigrationInterface {
  name = 'SuperadminMessagesAddChannelStatusAndSubjectColumns1766478700000';

  /** Adds IN_APP/DRAFT/SCHEDULED enum values, subject, scheduled_at, and active list index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "plat_msg_channel_enum" ADD VALUE IF NOT EXISTS 'IN_APP'`);
    await queryRunner.query(`ALTER TYPE "plat_msg_status_enum" ADD VALUE IF NOT EXISTS 'DRAFT'`);
    await queryRunner.query(
      `ALTER TYPE "plat_msg_status_enum" ADD VALUE IF NOT EXISTS 'SCHEDULED'`,
    );
    await queryRunner.query(`
      ALTER TABLE "platform_messages"
        ADD COLUMN IF NOT EXISTS "subject" varchar(200) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "scheduled_at" timestamptz NULL
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_plat_msg_created_at" ON "platform_messages" ("created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops added index and columns; enum values cannot be dropped safely in PostgreSQL. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_msg_created_at"`);
    await queryRunner.query(`
      ALTER TABLE "platform_messages"
        DROP COLUMN IF EXISTS "scheduled_at",
        DROP COLUMN IF EXISTS "subject"
    `);
  }
}
