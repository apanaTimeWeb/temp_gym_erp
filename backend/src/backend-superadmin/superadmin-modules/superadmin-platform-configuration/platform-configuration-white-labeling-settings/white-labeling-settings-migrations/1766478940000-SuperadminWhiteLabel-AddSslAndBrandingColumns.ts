// RESPONSIBILITY: Forward additive migration adding ssl_status, branding columns, and composite index to platform_custom_domains (Rules 15, 16, 39A).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (1766478040000 untouched).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminWhiteLabelAddSslAndBrandingColumns1766478940000 implements MigrationInterface {
  name = 'SuperadminWhiteLabelAddSslAndBrandingColumns1766478940000';

  /** Adds plat_domain_ssl_status_enum, ssl_status, logo_url, primary_color, and (gym_id, status) index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_domain_ssl_status_enum" AS ENUM ('PENDING', 'ISSUED', 'FAILED')`,
    );
    await queryRunner.query(`
      ALTER TABLE "platform_custom_domains"
        ADD COLUMN "ssl_status" "plat_domain_ssl_status_enum" NOT NULL DEFAULT 'PENDING',
        ADD COLUMN "logo_url" varchar(500) NULL,
        ADD COLUMN "primary_color" varchar(32) NULL
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_plat_domains_gym_status"
        ON "platform_custom_domains" ("gym_id", "status")
        WHERE "deleted_at" IS NULL
    `);
  }

  /** Drops index, additive columns, and SSL enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_domains_gym_status"`);
    await queryRunner.query(`
      ALTER TABLE "platform_custom_domains"
        DROP COLUMN IF EXISTS "primary_color",
        DROP COLUMN IF EXISTS "logo_url",
        DROP COLUMN IF EXISTS "ssl_status"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_domain_ssl_status_enum"`);
  }
}
