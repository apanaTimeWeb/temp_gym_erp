// RESPONSIBILITY: Creates TENANT_DB.tenant_settings table (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminSettingsCreateTenantSettingsTable1766478360000 implements MigrationInterface {
  name = 'AdminSettingsCreateTenantSettingsTable1766478360000';

  /** Creates tenant_settings with partial unique key index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "tenant_settings" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "setting_key" varchar(100) NOT NULL,
        "setting_value_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "business_timezone" varchar(64) NOT NULL DEFAULT 'Asia/Kolkata',
        CONSTRAINT "PK_tenant_settings" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_tenant_settings_key_active" ON "tenant_settings" ("gym_id", "setting_key") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops tenant_settings table cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "tenant_settings"`);
  }
}
