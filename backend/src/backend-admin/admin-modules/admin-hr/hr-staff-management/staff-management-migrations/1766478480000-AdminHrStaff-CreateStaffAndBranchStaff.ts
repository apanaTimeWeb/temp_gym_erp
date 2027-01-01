// RESPONSIBILITY: Creates TENANT_DB.staff and TENANT_DB.branch_staff junction tables (Rules 24, 53, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (closes RBG-19).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminHrStaffCreateStaffAndBranchStaff1766478480000 implements MigrationInterface {
  name = 'AdminHrStaffCreateStaffAndBranchStaff1766478480000';

  /** Creates staff and branch_staff tables with FKs and partial unique indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "staff_status_enum" AS ENUM ('ACTIVE', 'ON_LEAVE', 'INACTIVE', 'TERMINATED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "staff" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "primary_branch_id" uuid NOT NULL,
        "user_id" uuid NULL,
        "employee_code" varchar(32) NOT NULL,
        "full_name" varchar(120) NOT NULL,
        "email" varchar(254) NOT NULL,
        "phone" varchar(20) NOT NULL,
        "role_code" varchar(40) NOT NULL,
        "designation" varchar(80) NULL,
        "salary_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "aadhaar_encrypted" text NULL,
        "bank_account_encrypted" text NULL,
        "upi_id_encrypted" text NULL,
        "status" "staff_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "joined_date" date NULL,
        CONSTRAINT "PK_staff" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_staff_salary_nn" CHECK ("salary_minor" >= 0),
        CONSTRAINT "FK_staff_branches_prim_br_id" FOREIGN KEY ("primary_branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_staff_email_active" ON "staff" ("gym_id", "email") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_staff_emp_code_active" ON "staff" ("gym_id", "employee_code") WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "branch_staff" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "staff_id" uuid NOT NULL,
        "is_primary" boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_branch_staff" PRIMARY KEY ("id"),
        CONSTRAINT "FK_branch_staff_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_branch_staff_staff_st_id" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_branch_staff_pair" ON "branch_staff" ("branch_id", "staff_id") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops branch_staff, staff, and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "branch_staff"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "staff"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "staff_status_enum"`);
  }
}
