// RESPONSIBILITY: Creates MASTER_DB.platform_notifications with FK to users and Rule 111 soft-delete support (Rules 24, 60, 100, 111).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminNotificationsCreateNotificationsTable1766477740000 implements MigrationInterface {
  name = 'SuperadminNotificationsCreateNotificationsTable1766477740000';

  /** Creates platform_notifications table with user index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_notifications" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "user_id" uuid NOT NULL,
        "title" varchar(160) NOT NULL,
        "body" varchar(1000) NOT NULL,
        "read_at" timestamptz NULL,
        CONSTRAINT "PK_platform_notifications" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_notif_users_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_notif_user_read" ON "platform_notifications" ("user_id", "read_at")`,
    );
  }

  /** Drops platform_notifications table cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_notifications"`);
  }
}
