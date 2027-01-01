// RESPONSIBILITY: Creates TENANT_DB.trainer_notes with FKs to branches, members, and staff (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class TrainerNotesCreateTrainerNotesTable1766480640000 implements MigrationInterface {
  name = 'TrainerNotesCreateTrainerNotesTable1766480640000';

  /** Creates trainer_notes table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "trainer_notes" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "member_id" uuid NOT NULL,
        "trainer_staff_id" uuid NOT NULL,
        "note_text" text NOT NULL,
        CONSTRAINT "PK_trainer_notes" PRIMARY KEY ("id"),
        CONSTRAINT "FK_tr_notes_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_tr_notes_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_tr_notes_staff_tr_id" FOREIGN KEY ("trainer_staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops trainer_notes cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "trainer_notes"`);
  }
}
