// RESPONSIBILITY: Creates MASTER_DB.platform_custom_domains with FK to platform_gyms (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminWhiteLabelCreateCustomDomainsTable1766478040000 implements MigrationInterface {
  name = 'SuperadminWhiteLabelCreateCustomDomainsTable1766478040000';

  /** Creates platform_custom_domains table and unique active domain index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_domain_status_enum" AS ENUM ('PENDING', 'VERIFIED', 'FAILED', 'DISABLED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_custom_domains" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "domain" varchar(253) NOT NULL,
        "status" "plat_domain_status_enum" NOT NULL DEFAULT 'PENDING',
        "verified_at" timestamptz NULL,
        CONSTRAINT "PK_platform_custom_domains" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_domains_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_domains_domain_active" ON "platform_custom_domains" ("domain") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops platform_custom_domains table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_custom_domains"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_domain_status_enum"`);
  }
}
