// RESPONSIBILITY: Creates TENANT_DB.notifications table with Rule 111 soft-delete support (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminCommNotifsCreateNotificationsTable1766479440000 implements MigrationInterface {
  name = 'AdminCommNotifsCreateNotificationsTable1766479440000';

  /** Creates notifications table and recipient/read index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "notifications" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "recipient_user_id" uuid NOT NULL,
        "title" varchar(160) NOT NULL,
        "body" varchar(1000) NOT NULL,
        "read_at" timestamptz NULL,
        CONSTRAINT "PK_notifications" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_notifs_recipient_read" ON "notifications" ("recipient_user_id", "read_at")`,
    );
  }

  /** Drops notifications cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "notifications"`);
  }
}
