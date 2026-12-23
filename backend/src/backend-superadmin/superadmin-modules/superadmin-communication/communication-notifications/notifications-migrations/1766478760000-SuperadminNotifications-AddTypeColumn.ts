// RESPONSIBILITY: Forward additive migration adding plat_notif_type_enum, type column, and active inbox index to MASTER_DB.platform_notifications (Rules 24, 60, 95, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive upgrade (never rewrites applied 1766477740000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminNotificationsAddTypeColumn1766478760000 implements MigrationInterface {
  name = 'SuperadminNotificationsAddTypeColumn1766478760000';

  /** Creates plat_notif_type_enum, adds type column defaulting to INFO, and indexes active user inbox. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_notif_type_enum" AS ENUM ('INFO', 'WARNING', 'CRITICAL')`,
    );
    await queryRunner.query(`
      ALTER TABLE "platform_notifications"
        ADD COLUMN IF NOT EXISTS "type" "plat_notif_type_enum" NOT NULL DEFAULT 'INFO'
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_plat_notif_user_created" ON "platform_notifications" ("user_id", "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops added index, type column, and plat_notif_type_enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_notif_user_created"`);
    await queryRunner.query(`ALTER TABLE "platform_notifications" DROP COLUMN IF EXISTS "type"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_notif_type_enum"`);
  }
}
