// RESPONSIBILITY: Forward migration adding goal, macros, description, status, deletion-request & audit cols + indexes to TENANT_DB.diet_plans (Rules 24A, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> ADDITIVE / REVERSIBLE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerDietPlansAddMacrosStatusAndDeletionRequests1766483280000
  implements MigrationInterface
{
  name = 'ManagerDietPlansAddMacrosStatusAndDeletionRequests1766483280000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "diet_plans"
        ADD COLUMN "goal" varchar(60) NOT NULL DEFAULT 'Maintenance',
        ADD COLUMN "protein_g" integer NULL,
        ADD COLUMN "carbs_g" integer NULL,
        ADD COLUMN "fats_g" integer NULL,
        ADD COLUMN "description" varchar(300) NULL,
        ADD COLUMN "is_active" boolean NOT NULL DEFAULT true,
        ADD COLUMN "deletion_requested" boolean NOT NULL DEFAULT false,
        ADD COLUMN "deletion_reason" varchar(500) NULL,
        ADD COLUMN "created_by_id" uuid NULL,
        ADD COLUMN "created_by_name" varchar(120) NULL,
        ADD COLUMN "updated_by_id" uuid NULL,
        ADD CONSTRAINT "CHK_diet_plans_cal_max" CHECK ("calories_target" IS NULL OR "calories_target" <= 1000000),
        ADD CONSTRAINT "CHK_diet_plans_protein_rng" CHECK ("protein_g" IS NULL OR ("protein_g" >= 0 AND "protein_g" <= 1000000)),
        ADD CONSTRAINT "CHK_diet_plans_carbs_rng" CHECK ("carbs_g" IS NULL OR ("carbs_g" >= 0 AND "carbs_g" <= 1000000)),
        ADD CONSTRAINT "CHK_diet_plans_fats_rng" CHECK ("fats_g" IS NULL OR ("fats_g" >= 0 AND "fats_g" <= 1000000))
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_diet_plans_gym_goal"
        ON "diet_plans" ("gym_id", "goal")
        WHERE "deleted_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_diet_plans_gym_del_req"
        ON "diet_plans" ("gym_id", "deletion_requested")
        WHERE "deleted_at" IS NULL AND "deletion_requested" = true
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_diet_plans_gym_title_active"
        ON "diet_plans" ("gym_id", lower("title"))
        WHERE "deleted_at" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_diet_plans_gym_title_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_diet_plans_gym_del_req"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_diet_plans_gym_goal"`);
    await queryRunner.query(`
      ALTER TABLE "diet_plans"
        DROP CONSTRAINT IF EXISTS "CHK_diet_plans_fats_rng",
        DROP CONSTRAINT IF EXISTS "CHK_diet_plans_carbs_rng",
        DROP CONSTRAINT IF EXISTS "CHK_diet_plans_protein_rng",
        DROP CONSTRAINT IF EXISTS "CHK_diet_plans_cal_max",
        DROP COLUMN IF EXISTS "updated_by_id",
        DROP COLUMN IF EXISTS "created_by_name",
        DROP COLUMN IF EXISTS "created_by_id",
        DROP COLUMN IF EXISTS "deletion_reason",
        DROP COLUMN IF EXISTS "deletion_requested",
        DROP COLUMN IF EXISTS "is_active",
        DROP COLUMN IF EXISTS "description",
        DROP COLUMN IF EXISTS "fats_g",
        DROP COLUMN IF EXISTS "carbs_g",
        DROP COLUMN IF EXISTS "protein_g",
        DROP COLUMN IF EXISTS "goal"
    `);
  }
}
