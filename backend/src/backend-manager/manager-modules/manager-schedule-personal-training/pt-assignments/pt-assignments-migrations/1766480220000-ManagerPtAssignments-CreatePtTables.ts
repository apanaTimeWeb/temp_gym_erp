// RESPONSIBILITY: Creates TENANT_DB.pt_packages and pt_assignments (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerPtAssignmentsCreatePtTables1766480220000 implements MigrationInterface {
  name = 'ManagerPtAssignmentsCreatePtTables1766480220000';

  /** Creates pt_packages and pt_assignments tables with FKs. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "pt_assignments_status_enum" AS ENUM ('ACTIVE', 'COMPLETED', 'EXPIRED', 'CANCELLED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "pt_packages" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "name" varchar(120) NOT NULL,
        "session_count" integer NOT NULL,
        "price_minor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "validity_days" integer NOT NULL DEFAULT 30,
        CONSTRAINT "PK_pt_packages" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_pt_pkg_vals_pos" CHECK ("session_count" > 0 AND "price_minor" >= 0 AND "validity_days" > 0),
        CONSTRAINT "FK_pt_pkg_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "pt_assignments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "member_id" uuid NOT NULL,
        "trainer_staff_id" uuid NOT NULL,
        "package_id" uuid NOT NULL,
        "remaining_sessions" integer NOT NULL DEFAULT 0,
        "price_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "status" "pt_assignments_status_enum" NOT NULL DEFAULT 'ACTIVE',
        CONSTRAINT "PK_pt_assignments" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_pt_assign_rem_nn" CHECK ("remaining_sessions" >= 0 AND "price_minor" >= 0),
        CONSTRAINT "FK_pt_assign_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_pt_assign_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_pt_assign_staff_tr_id" FOREIGN KEY ("trainer_staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_pt_assign_pt_pkg_pkg_id" FOREIGN KEY ("package_id") REFERENCES "pt_packages"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops pt_assignments, pt_packages, and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "pt_assignments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "pt_packages"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "pt_assignments_status_enum"`);
  }
}
