// RESPONSIBILITY: Adds typed gym_id FK, scopes, last_used_at, and rate_limit_label to platform_integration_api_keys (Rules 24, 39A, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (1766477860000 untouched).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminIntegrationsAddTenantScopesAndUsageColumns1766478820000 implements MigrationInterface {
  name = 'SuperadminIntegrationsAddTenantScopesAndUsageColumns1766478820000';

  /** Adds typed tenant binding, scope array check, usage timestamp, and rate-limit label columns. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "platform_integration_api_keys"
        ADD COLUMN "gym_id" uuid NULL,
        ADD COLUMN "scopes" text[] NOT NULL DEFAULT ARRAY['READ']::text[],
        ADD COLUMN "last_used_at" timestamptz NULL,
        ADD COLUMN "rate_limit_label" varchar(40) NOT NULL DEFAULT '100/min'
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_integration_api_keys"
        ADD CONSTRAINT "FK_plat_int_keys_gyms_gym_id"
          FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT,
        ADD CONSTRAINT "CHK_plat_int_keys_scopes_nn"
          CHECK (cardinality("scopes") >= 1)
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_int_keys_gym_id" ON "platform_integration_api_keys" ("gym_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_int_keys_int_created" ON "platform_integration_api_keys" ("integration_id", "created_at")`,
    );
  }

  /** Reverts added indexes, constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_int_keys_int_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_int_keys_gym_id"`);
    await queryRunner.query(`
      ALTER TABLE "platform_integration_api_keys"
        DROP CONSTRAINT IF EXISTS "CHK_plat_int_keys_scopes_nn",
        DROP CONSTRAINT IF EXISTS "FK_plat_int_keys_gyms_gym_id",
        DROP COLUMN IF EXISTS "rate_limit_label",
        DROP COLUMN IF EXISTS "last_used_at",
        DROP COLUMN IF EXISTS "scopes",
        DROP COLUMN IF EXISTS "gym_id"
    `);
  }
}
