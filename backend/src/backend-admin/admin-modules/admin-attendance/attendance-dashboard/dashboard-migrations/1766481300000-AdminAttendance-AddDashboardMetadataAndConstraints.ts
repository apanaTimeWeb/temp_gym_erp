// RESPONSIBILITY: Additive forward migration adding ON_LEAVE status, session/method enums, staff snapshot cols, CHECKs, and unique daily index (Rules 24, 39A, 60, 71, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766478840000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE (enum value ON_LEAVE retained on down for PG safety). */
export class AdminAttendanceAddDashboardMetadataAndConstraints1766481300000
  implements MigrationInterface
{
  name = 'AdminAttendanceAddDashboardMetadataAndConstraints1766481300000';

  /** Extends attend_status_enum and adds typed dashboard columns, constraints, and scoped indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "attend_status_enum" ADD VALUE IF NOT EXISTS 'ON_LEAVE'`,
    );
    await queryRunner.query(
      `CREATE TYPE "attend_session_type_enum" AS ENUM ('GENERAL', 'PT', 'CLASS')`,
    );
    await queryRunner.query(
      `CREATE TYPE "attend_checkin_method_enum" AS ENUM ('QR', 'MANUAL', 'BIOMETRIC')`,
    );

    await queryRunner.query(`
      ALTER TABLE "attendance_records"
        ADD COLUMN IF NOT EXISTS "session_type" "attend_session_type_enum" NULL,
        ADD COLUMN IF NOT EXISTS "check_in_method" "attend_checkin_method_enum" NULL,
        ADD COLUMN IF NOT EXISTS "trainer_id" uuid NULL,
        ADD COLUMN IF NOT EXISTS "staff_role_label" varchar(40) NULL,
        ADD COLUMN IF NOT EXISTS "shift_label" varchar(40) NULL,
        ADD COLUMN IF NOT EXISTS "admin_notes" varchar(300) NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "attendance_records"
        ADD CONSTRAINT "FK_attend_staff_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "staff"("id") ON DELETE SET NULL,
        ADD CONSTRAINT "CHK_attend_checkout_ge_in" CHECK ("check_out_at" IS NULL OR "check_in_at" IS NULL OR "check_out_at" >= "check_in_at"),
        ADD CONSTRAINT "CHK_attend_notes_len" CHECK ("admin_notes" IS NULL OR char_length("admin_notes") <= 300)
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_attend_subject_date_active" ON "attendance_records" ("gym_id", "subject_type", "subject_id", "attendance_date") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_attend_gym_type_date" ON "attendance_records" ("gym_id", "subject_type", "attendance_date" DESC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive columns, constraints, indexes, and newly created enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_attend_gym_type_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_attend_subject_date_active"`);

    await queryRunner.query(`
      ALTER TABLE "attendance_records"
        DROP CONSTRAINT IF EXISTS "CHK_attend_notes_len",
        DROP CONSTRAINT IF EXISTS "CHK_attend_checkout_ge_in",
        DROP CONSTRAINT IF EXISTS "FK_attend_staff_trainer_id"
    `);

    await queryRunner.query(`
      ALTER TABLE "attendance_records"
        DROP COLUMN IF EXISTS "admin_notes",
        DROP COLUMN IF EXISTS "shift_label",
        DROP COLUMN IF EXISTS "staff_role_label",
        DROP COLUMN IF EXISTS "trainer_id",
        DROP COLUMN IF EXISTS "check_in_method",
        DROP COLUMN IF EXISTS "session_type"
    `);

    await queryRunner.query(`DROP TYPE IF EXISTS "attend_checkin_method_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "attend_session_type_enum"`);
  }
}
