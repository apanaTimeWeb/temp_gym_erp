// RESPONSIBILITY: Forward migration adding muscle_groups jsonb, difficulty enum, category, audit cols & unique index to TENANT_DB.exercises (Rules 24A, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> ADDITIVE / REVERSIBLE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerExerciseLibAddMuscleGroupsDifficultyAndAudit1766483160000
  implements MigrationInterface
{
  name = 'ManagerExerciseLibAddMuscleGroupsDifficultyAndAudit1766483160000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "exercises_difficulty_enum" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')
    `);
    await queryRunner.query(`
      ALTER TABLE "exercises"
        ADD COLUMN "muscle_groups" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN "difficulty" "exercises_difficulty_enum" NOT NULL DEFAULT 'BEGINNER',
        ADD COLUMN "category" varchar(64) NULL,
        ADD COLUMN "created_by_id" uuid NULL,
        ADD COLUMN "updated_by_id" uuid NULL
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_exercises_gym_diff"
        ON "exercises" ("gym_id", "difficulty")
        WHERE "deleted_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_exercises_gym_name_active"
        ON "exercises" ("gym_id", lower("name"))
        WHERE "deleted_at" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_exercises_gym_name_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exercises_gym_diff"`);
    await queryRunner.query(`
      ALTER TABLE "exercises"
        DROP COLUMN IF EXISTS "updated_by_id",
        DROP COLUMN IF EXISTS "created_by_id",
        DROP COLUMN IF EXISTS "category",
        DROP COLUMN IF EXISTS "difficulty",
        DROP COLUMN IF EXISTS "muscle_groups"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "exercises_difficulty_enum"`);
  }
}
