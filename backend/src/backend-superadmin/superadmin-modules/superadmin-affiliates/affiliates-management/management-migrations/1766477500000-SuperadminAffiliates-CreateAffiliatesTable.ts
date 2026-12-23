// RESPONSIBILITY: Creates MASTER_DB.platform_affiliates with basis-point bounds check (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminAffiliatesCreateAffiliatesTable1766477500000 implements MigrationInterface {
  name = 'SuperadminAffiliatesCreateAffiliatesTable1766477500000';

  /** Creates platform_affiliates table and partial unique code index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_aff_status_enum" AS ENUM ('ACTIVE', 'PAUSED', 'BLOCKED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_affiliates" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "code" varchar(40) NOT NULL,
        "name" varchar(120) NOT NULL,
        "email" varchar(254) NOT NULL,
        "commission_bps" integer NOT NULL DEFAULT 1000,
        "status" "plat_aff_status_enum" NOT NULL DEFAULT 'ACTIVE',
        CONSTRAINT "PK_platform_affiliates" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_aff_comm_bps" CHECK ("commission_bps" >= 0 AND "commission_bps" <= 10000)
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_aff_code_active" ON "platform_affiliates" ("code") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops platform_affiliates table and status enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_affiliates"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_aff_status_enum"`);
  }
}
