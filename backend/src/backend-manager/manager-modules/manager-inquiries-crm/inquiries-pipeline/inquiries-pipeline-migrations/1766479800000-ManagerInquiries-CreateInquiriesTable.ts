// RESPONSIBILITY: Creates TENANT_DB.inquiries with FKs to branches and membership_plans (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerInquiriesCreateInquiriesTable1766479800000 implements MigrationInterface {
  name = 'ManagerInquiriesCreateInquiriesTable1766479800000';

  /** Creates inquiries table and branch/status index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "inquiries_status_enum" AS ENUM ('NEW', 'CONTACTED', 'TRIAL_BOOKED', 'CONVERTED', 'LOST')`,
    );

    await queryRunner.query(`
      CREATE TABLE "inquiries" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "plan_id" uuid NULL,
        "full_name" varchar(120) NOT NULL,
        "phone" varchar(20) NOT NULL,
        "email" varchar(254) NULL,
        "source" varchar(64) NULL,
        "follow_up_date" date NULL,
        "status" "inquiries_status_enum" NOT NULL DEFAULT 'NEW',
        CONSTRAINT "PK_inquiries" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inquiries_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_inquiries_mem_plans_plan_id" FOREIGN KEY ("plan_id") REFERENCES "membership_plans"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_inquiries_branch_status" ON "inquiries" ("branch_id", "status")`,
    );
  }

  /** Drops inquiries table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "inquiries"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "inquiries_status_enum"`);
  }
}
