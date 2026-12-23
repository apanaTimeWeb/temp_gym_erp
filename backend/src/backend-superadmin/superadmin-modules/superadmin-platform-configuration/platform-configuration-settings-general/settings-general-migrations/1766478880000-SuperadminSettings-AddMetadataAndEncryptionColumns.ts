// RESPONSIBILITY: Forward additive migration adding typed metadata and encrypted secret storage to platform_settings (Rules 15, 16, 39A, 53).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (1766477980000 untouched).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminSettingsAddMetadataAndEncryptionColumns1766478880000 implements MigrationInterface {
  name = 'SuperadminSettingsAddMetadataAndEncryptionColumns1766478880000';

  /** Adds category, data_type, is_sensitive, and value_encrypted columns plus constraints and index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "platform_settings"
        ADD COLUMN "category" varchar(60) NOT NULL DEFAULT 'General',
        ADD COLUMN "data_type" varchar(20) NOT NULL DEFAULT 'string',
        ADD COLUMN "is_sensitive" boolean NOT NULL DEFAULT false,
        ADD COLUMN "value_encrypted" text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_settings"
        ADD CONSTRAINT "CHK_plat_settings_data_type"
          CHECK ("data_type" IN ('string', 'number', 'boolean')),
        ADD CONSTRAINT "CHK_plat_settings_category_nn"
          CHECK (btrim("category") <> '')
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_plat_settings_category"
        ON "platform_settings" ("category")
        WHERE "deleted_at" IS NULL
    `);
  }

  /** Drops index, constraints, and additive columns cleanly without touching base table rows. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_settings_category"`);
    await queryRunner.query(`
      ALTER TABLE "platform_settings"
        DROP CONSTRAINT IF EXISTS "CHK_plat_settings_category_nn",
        DROP CONSTRAINT IF EXISTS "CHK_plat_settings_data_type"
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_settings"
        DROP COLUMN IF EXISTS "value_encrypted",
        DROP COLUMN IF EXISTS "is_sensitive",
        DROP COLUMN IF EXISTS "data_type",
        DROP COLUMN IF EXISTS "category"
    `);
  }
}
