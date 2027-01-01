// RESPONSIBILITY: Creates TENANT_DB.exercises library table (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerExerciseLibCreateExercisesTable1766480340000 implements MigrationInterface {
  name = 'ManagerExerciseLibCreateExercisesTable1766480340000';

  /** Creates exercises table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "exercises" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "name" varchar(120) NOT NULL,
        "muscle_group" varchar(64) NOT NULL,
        "equipment" varchar(80) NULL,
        "instructions" text NULL,
        CONSTRAINT "PK_exercises" PRIMARY KEY ("id")
      )
    `);
  }

  /** Drops exercises cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "exercises"`);
  }
}
