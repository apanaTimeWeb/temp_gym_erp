// RESPONSIBILITY: Creates TENANT_DB.trainer_shifts table with weekday CHECK (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerTrainerScheduleCreateShiftsTable1766480280000 implements MigrationInterface {
  name = 'ManagerTrainerScheduleCreateShiftsTable1766480280000';

  /** Creates trainer_shifts table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "trainer_shifts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "staff_id" uuid NOT NULL,
        "day_of_week" integer NOT NULL,
        "start_time" varchar(5) NOT NULL,
        "end_time" varchar(5) NOT NULL,
        CONSTRAINT "PK_trainer_shifts" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_tr_shifts_dow" CHECK ("day_of_week" >= 0 AND "day_of_week" <= 6),
        CONSTRAINT "CHK_tr_shifts_time_range" CHECK ("end_time" > "start_time"),
        CONSTRAINT "FK_tr_shifts_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_tr_shifts_staff_st_id" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops trainer_shifts cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "trainer_shifts"`);
  }
}
