// RESPONSIBILITY: Creates TENANT_DB.diet_plans and assigned_diet_plans (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerDietPlansCreateDietTables1766480460000 implements MigrationInterface {
  name = 'ManagerDietPlansCreateDietTables1766480460000';

  /** Creates diet_plans and assigned_diet_plans with FKs. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "diet_plans" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "title" varchar(140) NOT NULL,
        "calories_target" integer NULL,
        "plan_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
        CONSTRAINT "PK_diet_plans" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_diet_plans_cal_pos" CHECK ("calories_target" IS NULL OR "calories_target" > 0)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "assigned_diet_plans" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "member_id" uuid NOT NULL,
        "diet_plan_id" uuid NOT NULL,
        "start_date" date NOT NULL,
        "end_date" date NULL,
        CONSTRAINT "PK_assigned_diet_plans" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_asg_dp_date_range" CHECK ("end_date" IS NULL OR "end_date" >= "start_date"),
        CONSTRAINT "FK_asg_dp_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_asg_dp_dplans_dp_id" FOREIGN KEY ("diet_plan_id") REFERENCES "diet_plans"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops assigned_diet_plans and diet_plans cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "assigned_diet_plans"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "diet_plans"`);
  }
}
