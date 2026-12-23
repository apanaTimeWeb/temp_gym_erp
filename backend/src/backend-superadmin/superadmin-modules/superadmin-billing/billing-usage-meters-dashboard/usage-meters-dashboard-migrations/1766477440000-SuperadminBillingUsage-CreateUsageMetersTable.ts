// RESPONSIBILITY: Creates MASTER_DB.platform_usage_meters with FK to platform_gyms and daily unique index (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBillingUsageCreateUsageMetersTable1766477440000 implements MigrationInterface {
  name = 'SuperadminBillingUsageCreateUsageMetersTable1766477440000';

  /** Creates platform_usage_meters table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_usage_meters" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "metric_key" varchar(80) NOT NULL,
        "metric_value" bigint NOT NULL DEFAULT 0,
        "period_date" date NOT NULL,
        CONSTRAINT "PK_platform_usage_meters" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_usage_val_nn" CHECK ("metric_value" >= 0),
        CONSTRAINT "FK_plat_usage_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_usage_gym_key_date" ON "platform_usage_meters" ("gym_id", "metric_key", "period_date") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops platform_usage_meters table cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_usage_meters"`);
  }
}
