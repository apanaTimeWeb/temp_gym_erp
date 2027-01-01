// RESPONSIBILITY: Creates TENANT_DB.workout_plans and assigned_workout_plans (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerWorkoutPlansCreateWorkoutTables1766480400000 implements MigrationInterface {
  name = 'ManagerWorkoutPlansCreateWorkoutTables1766480400000';

  /** Creates workout_plans and assigned_workout_plans with FKs. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "workout_plans" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "title" varchar(140) NOT NULL,
        "goal" varchar(80) NULL,
        "plan_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
        CONSTRAINT "PK_workout_plans" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "assigned_workout_plans" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "member_id" uuid NOT NULL,
        "workout_plan_id" uuid NOT NULL,
        "start_date" date NOT NULL,
        "end_date" date NULL,
        CONSTRAINT "PK_assigned_workout_plans" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_asg_wp_date_range" CHECK ("end_date" IS NULL OR "end_date" >= "start_date"),
        CONSTRAINT "FK_asg_wp_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_asg_wp_wplans_wp_id" FOREIGN KEY ("workout_plan_id") REFERENCES "workout_plans"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops assigned_workout_plans and workout_plans cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "assigned_workout_plans"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "workout_plans"`);
  }
}
