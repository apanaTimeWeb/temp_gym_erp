// RESPONSIBILITY: Creates TENANT_DB.member_progress_logs with encrypted medical notes and integer units (Rules 24, 53, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class TrainerProgressCreateProgressLogsTable1766480580000 implements MigrationInterface {
  name = 'TrainerProgressCreateProgressLogsTable1766480580000';

  /** Creates member_progress_logs table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "member_progress_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "member_id" uuid NOT NULL,
        "trainer_staff_id" uuid NOT NULL,
        "recorded_date" date NOT NULL,
        "weight_grams" integer NULL,
        "body_fat_bps" integer NULL,
        "measurements_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "medical_notes_encrypted" text NULL,
        CONSTRAINT "PK_member_progress_logs" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_mem_prog_weight_pos" CHECK ("weight_grams" IS NULL OR "weight_grams" > 0),
        CONSTRAINT "CHK_mem_prog_bf_bps" CHECK ("body_fat_bps" IS NULL OR ("body_fat_bps" >= 0 AND "body_fat_bps" <= 10000)),
        CONSTRAINT "FK_mem_prog_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_mem_prog_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_mem_prog_staff_tr_id" FOREIGN KEY ("trainer_staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_mem_prog_mem_date" ON "member_progress_logs" ("member_id", "recorded_date")`,
    );
  }

  /** Drops member_progress_logs cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "member_progress_logs"`);
  }
}
