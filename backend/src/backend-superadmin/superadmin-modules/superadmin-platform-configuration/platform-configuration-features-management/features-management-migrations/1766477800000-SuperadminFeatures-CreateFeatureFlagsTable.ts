// RESPONSIBILITY: Creates MASTER_DB.platform_feature_flags with dual partial unique indexes for global + per-gym flags (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminFeaturesCreateFeatureFlagsTable1766477800000 implements MigrationInterface {
  name = 'SuperadminFeaturesCreateFeatureFlagsTable1766477800000';

  /** Creates platform_feature_flags preventing duplicate NULL global flags and duplicate per-gym flags. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_feature_flags" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "flag_key" varchar(100) NOT NULL,
        "gym_id" uuid NULL,
        "is_enabled" boolean NOT NULL DEFAULT false,
        "description" varchar(240) NULL,
        "config_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
        CONSTRAINT "PK_platform_feature_flags" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_ff_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_ff_key_global" ON "platform_feature_flags" ("flag_key") WHERE "gym_id" IS NULL AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_ff_key_gym_id" ON "platform_feature_flags" ("flag_key", "gym_id") WHERE "gym_id" IS NOT NULL AND "deleted_at" IS NULL`,
    );
  }

  /** Drops platform_feature_flags table cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_feature_flags"`);
  }
}
