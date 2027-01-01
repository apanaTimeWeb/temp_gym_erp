// RESPONSIBILITY: Forward migration adding level enum, counts, duration, tags, is_active, audit cols & indexes to TENANT_DB.workout_plans (Rules 24A, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> ADDITIVE / REVERSIBLE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerWorkoutPlansAddPlanMetadataAndIndexes1766483220000
  implements MigrationInterface
{
  name = 'ManagerWorkoutPlansAddPlanMetadataAndIndexes1766483220000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "workout_plans_level_enum" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')
    `);
    await queryRunner.query(`
      ALTER TABLE "workout_plans"
        ADD COLUMN "level" "workout_plans_level_enum" NOT NULL DEFAULT 'BEGINNER',
        ADD COLUMN "days_count" integer NOT NULL DEFAULT 1,
        ADD COLUMN "exercises_count" integer NOT NULL DEFAULT 0,
        ADD COLUMN "duration" varchar(40) NOT NULL DEFAULT '',
        ADD COLUMN "tags" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN "is_active" boolean NOT NULL DEFAULT true,
        ADD COLUMN "created_by_id" uuid NULL,
        ADD COLUMN "updated_by_id" uuid NULL,
        ADD CONSTRAINT "CHK_wplans_days_count" CHECK ("days_count" >= 0 AND "days_count" <= 365),
        ADD CONSTRAINT "CHK_wplans_exercises_count" CHECK ("exercises_count" >= 0 AND "exercises_count" <= 500)
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_workout_plans_gym_level"
        ON "workout_plans" ("gym_id", "level")
        WHERE "deleted_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_workout_plans_gym_title_active"
        ON "workout_plans" ("gym_id", lower("title"))
        WHERE "deleted_at" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_workout_plans_gym_title_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_workout_plans_gym_level"`);
    await queryRunner.query(`
      ALTER TABLE "workout_plans"
        DROP CONSTRAINT IF EXISTS "CHK_wplans_exercises_count",
        DROP CONSTRAINT IF EXISTS "CHK_wplans_days_count",
        DROP COLUMN IF EXISTS "updated_by_id",
        DROP COLUMN IF EXISTS "created_by_id",
        DROP COLUMN IF EXISTS "is_active",
        DROP COLUMN IF EXISTS "tags",
        DROP COLUMN IF EXISTS "duration",
        DROP COLUMN IF EXISTS "exercises_count",
        DROP COLUMN IF EXISTS "days_count",
        DROP COLUMN IF EXISTS "level"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "workout_plans_level_enum"`);
  }
}
