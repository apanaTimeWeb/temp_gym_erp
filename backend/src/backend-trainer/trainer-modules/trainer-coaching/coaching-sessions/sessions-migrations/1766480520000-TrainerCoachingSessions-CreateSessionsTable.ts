// RESPONSIBILITY: Creates TENANT_DB.coaching_sessions with FKs to branches, members, and staff (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class TrainerCoachingSessionsCreateSessionsTable1766480520000 implements MigrationInterface {
  name = 'TrainerCoachingSessionsCreateSessionsTable1766480520000';

  /** Creates coaching_sessions table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "coach_sess_status_enum" AS ENUM ('SCHEDULED', 'COMPLETED', 'MISSED', 'CANCELLED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "coaching_sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "member_id" uuid NOT NULL,
        "trainer_staff_id" uuid NOT NULL,
        "scheduled_at" timestamptz NOT NULL,
        "duration_minutes" integer NOT NULL DEFAULT 60,
        "status" "coach_sess_status_enum" NOT NULL DEFAULT 'SCHEDULED',
        "notes" varchar(500) NULL,
        CONSTRAINT "PK_coaching_sessions" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_coach_sess_dur_pos" CHECK ("duration_minutes" > 0),
        CONSTRAINT "FK_coach_sess_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_coach_sess_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_coach_sess_staff_tr_id" FOREIGN KEY ("trainer_staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_coach_sess_tr_sched" ON "coaching_sessions" ("trainer_staff_id", "scheduled_at")`,
    );
  }

  /** Drops coaching_sessions and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "coaching_sessions"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "coach_sess_status_enum"`);
  }
}
