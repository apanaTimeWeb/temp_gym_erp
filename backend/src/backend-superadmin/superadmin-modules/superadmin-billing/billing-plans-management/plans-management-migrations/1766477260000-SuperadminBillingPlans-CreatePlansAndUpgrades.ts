// RESPONSIBILITY: Creates MASTER_DB.platform_saas_plans and platform_saas_plan_upgrade_requests (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBillingPlansCreatePlansAndUpgrades1766477260000 implements MigrationInterface {
  name = 'SuperadminBillingPlansCreatePlansAndUpgrades1766477260000';

  /** Creates SaaS plans catalog and upgrade requests tables with FKs and bounds checks. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_saas_plan_cycle_enum" AS ENUM ('MONTHLY', 'ANNUAL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "plat_saas_upg_status_enum" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_saas_plans" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "code" varchar(40) NOT NULL,
        "name" varchar(100) NOT NULL,
        "description" varchar(300) NULL,
        "price_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "billing_cycle" "plat_saas_plan_cycle_enum" NOT NULL DEFAULT 'MONTHLY',
        "member_limit" integer NOT NULL DEFAULT 100,
        "branch_limit" integer NOT NULL DEFAULT 1,
        "features_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_platform_saas_plans" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_saas_plans_price_nn" CHECK ("price_minor" >= 0),
        CONSTRAINT "CHK_plat_saas_plans_limits_pos" CHECK ("member_limit" > 0 AND "branch_limit" > 0)
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_saas_plans_code_active" ON "platform_saas_plans" ("code") WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_saas_plan_upgrade_requests" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "current_plan_id" uuid NULL,
        "requested_plan_id" uuid NOT NULL,
        "requested_by_user_id" uuid NULL,
        "status" "plat_saas_upg_status_enum" NOT NULL DEFAULT 'PENDING',
        "note" varchar(500) NULL,
        "decided_at" timestamptz NULL,
        CONSTRAINT "PK_plat_saas_plan_upg_reqs" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_upg_req_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_upg_req_curr_plan_id" FOREIGN KEY ("current_plan_id") REFERENCES "platform_saas_plans"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_upg_req_req_plan_id" FOREIGN KEY ("requested_plan_id") REFERENCES "platform_saas_plans"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_upg_req_users_user_id" FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_upg_req_gym_status" ON "platform_saas_plan_upgrade_requests" ("gym_id", "status")`,
    );
  }

  /** Drops upgrade requests, plans, and enum types in dependency order. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_saas_plan_upgrade_requests"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_saas_plans"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_saas_upg_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_saas_plan_cycle_enum"`);
  }
}
