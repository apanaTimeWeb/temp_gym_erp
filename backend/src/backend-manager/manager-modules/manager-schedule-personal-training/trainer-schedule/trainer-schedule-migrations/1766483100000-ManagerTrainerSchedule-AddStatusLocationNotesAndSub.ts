// RESPONSIBILITY: Forward migration adding status enum, notes, location, substitute FK, audit cols, time CHECK & index to TENANT_DB.trainer_shifts (Rules 24A, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> ADDITIVE / REVERSIBLE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerTrainerScheduleAddStatusLocationNotesAndSub1766483100000
  implements MigrationInterface
{
  name = 'ManagerTrainerScheduleAddStatusLocationNotesAndSub1766483100000';

  /** Adds status enum, notes, location, substitute_staff_id FK, audit cols, checks & index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "trainer_shifts_status_enum" AS ENUM ('ACTIVE', 'OFF', 'LEAVE')
    `);
    await queryRunner.query(`
      ALTER TABLE "trainer_shifts"
        ADD COLUMN "status" "trainer_shifts_status_enum" NOT NULL DEFAULT 'ACTIVE',
        ADD COLUMN "notes" varchar(500) NULL,
        ADD COLUMN "location" varchar(120) NULL,
        ADD COLUMN "substitute_staff_id" uuid NULL,
        ADD COLUMN "created_by_id" uuid NULL,
        ADD COLUMN "updated_by_id" uuid NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "trainer_shifts"
        ADD CONSTRAINT "CHK_tr_shifts_time_fmt"
          CHECK ("start_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' AND "end_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
        ADD CONSTRAINT "CHK_tr_shifts_no_self_sub"
          CHECK ("substitute_staff_id" IS NULL OR "substitute_staff_id" <> "staff_id"),
        ADD CONSTRAINT "FK_tr_shifts_staff_sub_id"
          FOREIGN KEY ("substitute_staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_tr_shifts_gym_br_staff_dow"
        ON "trainer_shifts" ("gym_id", "branch_id", "staff_id", "day_of_week")
        WHERE "deleted_at" IS NULL
    `);
  }

  /** Reverts added index, constraints, columns, and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_tr_shifts_gym_br_staff_dow"`);
    await queryRunner.query(`
      ALTER TABLE "trainer_shifts"
        DROP CONSTRAINT IF EXISTS "FK_tr_shifts_staff_sub_id",
        DROP CONSTRAINT IF EXISTS "CHK_tr_shifts_no_self_sub",
        DROP CONSTRAINT IF EXISTS "CHK_tr_shifts_time_fmt",
        DROP COLUMN IF EXISTS "updated_by_id",
        DROP COLUMN IF EXISTS "created_by_id",
        DROP COLUMN IF EXISTS "substitute_staff_id",
        DROP COLUMN IF EXISTS "location",
        DROP COLUMN IF EXISTS "notes",
        DROP COLUMN IF EXISTS "status"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "trainer_shifts_status_enum"`);
  }
}
