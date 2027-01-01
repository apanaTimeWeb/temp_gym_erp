// RESPONSIBILITY: Additive forward migration adding notification severity, CHECK constraints, and tenant+recipient partial unread indexes (Rules 24, 39A, 60, 100, 111).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479440000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminCommNotifsAddSeverityAndInboxIndexes1766481900000
  implements MigrationInterface
{
  name = 'AdminCommNotifsAddSeverityAndInboxIndexes1766481900000';

  /** Adds severity column, CHECK constraints, and tenant-scoped inbox/unread covering indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "notifications"
        ADD COLUMN IF NOT EXISTS "severity" varchar(16) NOT NULL DEFAULT 'INFO'
    `);

    await queryRunner.query(`
      ALTER TABLE "notifications"
        ADD CONSTRAINT "CHK_notifs_severity" CHECK ("severity" IN ('INFO', 'WARNING', 'CRITICAL')),
        ADD CONSTRAINT "CHK_notifs_title_nn" CHECK (length(btrim("title")) > 0)
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_notifs_gym_recipient_dt" ON "notifications" ("gym_id", "recipient_user_id", "read_at", "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_notifs_gym_unread" ON "notifications" ("gym_id", "recipient_user_id", "created_at" DESC) WHERE "read_at" IS NULL AND "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and severity column cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_notifs_gym_unread"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_notifs_gym_recipient_dt"`);

    await queryRunner.query(`
      ALTER TABLE "notifications"
        DROP CONSTRAINT IF EXISTS "CHK_notifs_title_nn",
        DROP CONSTRAINT IF EXISTS "CHK_notifs_severity"
    `);

    await queryRunner.query(`
      ALTER TABLE "notifications"
        DROP COLUMN IF EXISTS "severity"
    `);
  }
}
