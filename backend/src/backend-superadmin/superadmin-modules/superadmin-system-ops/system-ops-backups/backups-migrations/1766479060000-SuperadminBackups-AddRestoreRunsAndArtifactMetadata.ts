// RESPONSIBILITY: Additive migration adding artifact metadata, global schedule uniqueness, and restore runs ledger (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive reversible migration (1766478160000 untouched).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBackupsAddRestoreRunsAndArtifactMetadata1766479060000 implements MigrationInterface {
  name = 'SuperadminBackupsAddRestoreRunsAndArtifactMetadata1766479060000';

  /** Adds database_name, storage_ready, global schedule partial unique index, and platform_backup_restore_runs. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_backup_restore_status_enum" AS ENUM ('PENDING', 'RUNNING', 'PASSED', 'FAILED')`,
    );

    await queryRunner.query(
      `ALTER TABLE "platform_backups"
         ADD COLUMN "database_name" varchar(128) NULL,
         ADD COLUMN "storage_ready" boolean NOT NULL DEFAULT false`,
    );

    await queryRunner.query(
      `CREATE INDEX "IDX_plat_backups_created_at" ON "platform_backups" ("created_at" DESC)`,
    );

    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_bkp_sched_global_act"
         ON "platform_backup_schedules" ((true))
         WHERE "gym_id" IS NULL AND "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_backup_restore_runs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "backup_id" uuid NOT NULL,
        "gym_id" uuid NULL,
        "scope" varchar(160) NOT NULL,
        "status" "plat_backup_restore_status_enum" NOT NULL DEFAULT 'PENDING',
        "duration_minutes" integer NOT NULL DEFAULT 0,
        "requested_by_user_id" uuid NULL,
        "completed_at" timestamptz NULL,
        CONSTRAINT "PK_platform_backup_restore_runs" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_bkp_rest_dur_nn" CHECK ("duration_minutes" >= 0),
        CONSTRAINT "FK_plat_bkp_rest_backup_id" FOREIGN KEY ("backup_id") REFERENCES "platform_backups"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_bkp_rest_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_bkp_rest_user_id" FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "IDX_plat_bkp_rest_created_at" ON "platform_backup_restore_runs" ("created_at" DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_bkp_rest_backup_id" ON "platform_backup_restore_runs" ("backup_id")`,
    );
  }

  /** Reverses additive backup metadata, partial unique index, restore runs table, and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_bkp_rest_backup_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_bkp_rest_created_at"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_backup_restore_runs"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_plat_bkp_sched_global_act"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_backups_created_at"`);
    await queryRunner.query(
      `ALTER TABLE "platform_backups"
         DROP COLUMN IF EXISTS "storage_ready",
         DROP COLUMN IF EXISTS "database_name"`,
    );
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_backup_restore_status_enum"`);
  }
}
