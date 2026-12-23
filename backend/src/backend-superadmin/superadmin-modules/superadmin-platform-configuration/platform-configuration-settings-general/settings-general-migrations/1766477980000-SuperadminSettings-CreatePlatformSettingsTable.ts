// RESPONSIBILITY: Creates MASTER_DB.platform_settings with partial unique setting_key index (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminSettingsCreatePlatformSettingsTable1766477980000 implements MigrationInterface {
  name = 'SuperadminSettingsCreatePlatformSettingsTable1766477980000';

  /** Creates platform_settings table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_settings" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "setting_key" varchar(100) NOT NULL,
        "setting_value_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "description" varchar(240) NULL,
        CONSTRAINT "PK_platform_settings" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_settings_key_active" ON "platform_settings" ("setting_key") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops platform_settings table cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_settings"`);
  }
}
