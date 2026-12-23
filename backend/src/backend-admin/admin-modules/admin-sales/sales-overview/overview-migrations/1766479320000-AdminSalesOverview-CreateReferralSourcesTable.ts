// RESPONSIBILITY: Creates TENANT_DB.referral_sources with partial unique code index (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminSalesOverviewCreateReferralSourcesTable1766479320000 implements MigrationInterface {
  name = 'AdminSalesOverviewCreateReferralSourcesTable1766479320000';

  /** Creates referral_sources table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "referral_sources" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "code" varchar(40) NOT NULL,
        "label" varchar(100) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_referral_sources" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_referral_sources_code_active" ON "referral_sources" ("gym_id", "code") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops referral_sources cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "referral_sources"`);
  }
}
