// RESPONSIBILITY: Creates TENANT_DB.trainer_leave_requests with date range CHECK (Rules 24, 60, 71, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class TrainerLeavesCreateLeaveRequestsTable1766480700000 implements MigrationInterface {
  name = 'TrainerLeavesCreateLeaveRequestsTable1766480700000';

  /** Creates trainer_leave_requests table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "tr_leaves_status_enum" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "trainer_leave_requests" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "staff_id" uuid NOT NULL,
        "start_date" date NOT NULL,
        "end_date" date NOT NULL,
        "reason" varchar(300) NULL,
        "status" "tr_leaves_status_enum" NOT NULL DEFAULT 'PENDING',
        CONSTRAINT "PK_trainer_leave_requests" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_tr_leaves_date_range" CHECK ("end_date" >= "start_date"),
        CONSTRAINT "FK_tr_leaves_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_tr_leaves_staff_st_id" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops trainer_leave_requests and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "trainer_leave_requests"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "tr_leaves_status_enum"`);
  }
}
