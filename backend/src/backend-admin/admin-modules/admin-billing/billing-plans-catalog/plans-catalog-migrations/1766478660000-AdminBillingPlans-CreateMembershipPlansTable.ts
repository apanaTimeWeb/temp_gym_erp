// RESPONSIBILITY: Creates TENANT_DB.membership_plans with non-negative price CHECK (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminBillingPlansCreateMembershipPlansTable1766478660000 implements MigrationInterface {
  name = 'AdminBillingPlansCreateMembershipPlansTable1766478660000';

  /** Creates membership_plans table and partial unique code index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "membership_plans" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "code" varchar(40) NOT NULL,
        "name" varchar(120) NOT NULL,
        "description" varchar(300) NULL,
        "duration_days" integer NOT NULL,
        "price_minor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_membership_plans" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_mem_plans_price_nn" CHECK ("price_minor" >= 0),
        CONSTRAINT "CHK_mem_plans_dur_pos" CHECK ("duration_days" > 0)
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_mem_plans_gym_code_active" ON "membership_plans" ("gym_id", "code") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops membership_plans cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "membership_plans"`);
  }
}
