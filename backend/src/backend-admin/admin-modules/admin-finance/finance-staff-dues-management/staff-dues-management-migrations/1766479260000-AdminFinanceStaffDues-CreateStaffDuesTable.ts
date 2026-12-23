// RESPONSIBILITY: Creates TENANT_DB.staff_dues with FKs to branches and staff (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinanceStaffDuesCreateStaffDuesTable1766479260000 implements MigrationInterface {
  name = 'AdminFinanceStaffDuesCreateStaffDuesTable1766479260000';

  /** Creates staff_dues table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "staff_dues_status_enum" AS ENUM ('OPEN', 'PARTIAL', 'SETTLED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "staff_dues" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "staff_id" uuid NOT NULL,
        "due_minor" integer NOT NULL DEFAULT 0,
        "settled_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "status" "staff_dues_status_enum" NOT NULL DEFAULT 'OPEN',
        CONSTRAINT "PK_staff_dues" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_staff_dues_amts_nn" CHECK ("due_minor" >= 0 AND "settled_minor" >= 0),
        CONSTRAINT "FK_staff_dues_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_staff_dues_staff_staff_id" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops staff_dues table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "staff_dues"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "staff_dues_status_enum"`);
  }
}
