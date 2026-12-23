// RESPONSIBILITY: Creates TENANT_DB.attendance_records with FK to branches and daily indexes (Rules 24, 60, 71, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminAttendanceCreateAttendanceRecordsTable1766478840000 implements MigrationInterface {
  name = 'AdminAttendanceCreateAttendanceRecordsTable1766478840000';

  /** Creates attendance_records table and branch/date/subject indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "attend_subject_type_enum" AS ENUM ('MEMBER', 'STAFF')`);
    await queryRunner.query(
      `CREATE TYPE "attend_status_enum" AS ENUM ('PRESENT', 'ABSENT', 'LATE')`,
    );

    await queryRunner.query(`
      CREATE TABLE "attendance_records" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "subject_type" "attend_subject_type_enum" NOT NULL,
        "subject_id" uuid NOT NULL,
        "attendance_date" date NOT NULL,
        "status" "attend_status_enum" NOT NULL DEFAULT 'PRESENT',
        "check_in_at" timestamptz NULL,
        "check_out_at" timestamptz NULL,
        CONSTRAINT "PK_attendance_records" PRIMARY KEY ("id"),
        CONSTRAINT "FK_attend_branches_branch_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_attend_branch_date" ON "attendance_records" ("branch_id", "attendance_date")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_attend_subject_date" ON "attendance_records" ("subject_type", "subject_id", "attendance_date")`,
    );
  }

  /** Drops attendance_records and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "attendance_records"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "attend_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "attend_subject_type_enum"`);
  }
}
