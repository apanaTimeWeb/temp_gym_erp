// RESPONSIBILITY: Creates MASTER_DB.platform_integrations and platform_integration_api_keys (Rules 24, 53, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminIntegrationsCreateIntegrationTables1766477860000 implements MigrationInterface {
  name = 'SuperadminIntegrationsCreateIntegrationTables1766477860000';

  /** Creates integrations registry and hashed API key table with explicit constraints. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_integrations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "provider_key" varchar(64) NOT NULL,
        "display_name" varchar(120) NOT NULL,
        "is_enabled" boolean NOT NULL DEFAULT false,
        "config_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "api_secret_encrypted" text NULL,
        CONSTRAINT "PK_platform_integrations" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_integ_provider_active" ON "platform_integrations" ("provider_key") WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_integration_api_keys" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "integration_id" uuid NOT NULL,
        "label" varchar(100) NOT NULL,
        "key_prefix" varchar(16) NOT NULL,
        "key_hash" varchar(64) NOT NULL,
        "revoked_at" timestamptz NULL,
        CONSTRAINT "PK_plat_integration_api_keys" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_int_keys_int_id" FOREIGN KEY ("integration_id") REFERENCES "platform_integrations"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_int_keys_hash_active" ON "platform_integration_api_keys" ("key_hash") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops API keys and integrations tables cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_integration_api_keys"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_integrations"`);
  }
}
