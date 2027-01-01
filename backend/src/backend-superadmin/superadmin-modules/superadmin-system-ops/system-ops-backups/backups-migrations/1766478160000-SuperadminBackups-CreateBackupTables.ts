// RESPONSIBILITY: Creates MASTER_DB.platform_backup_schedules and platform_backups (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBackupsCreateBackupTables1766478160000 implements MigrationInterface {
  name = 'SuperadminBackupsCreateBackupTables1766478160000';

  /** Creates backup schedule and artifact tables with nullable gym_id for MASTER_DB backups. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_backup_status_enum" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_backup_schedules" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NULL,
        "name" varchar(120) NOT NULL,
        "cron_expr" varchar(64) NOT NULL,
        "retention_days" integer NOT NULL DEFAULT 30,
        "is_enabled" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_platform_backup_schedules" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_bkp_sched_ret_pos" CHECK ("retention_days" > 0),
        CONSTRAINT "FK_plat_bkp_sched_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "platform_backups" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NULL,
        "schedule_id" uuid NULL,
        "object_key" varchar(255) NOT NULL,
        "status" "plat_backup_status_enum" NOT NULL DEFAULT 'PENDING',
        "size_bytes" bigint NOT NULL DEFAULT 0,
        "completed_at" timestamptz NULL,
        CONSTRAINT "PK_platform_backups" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_backups_size_nn" CHECK ("size_bytes" >= 0),
        CONSTRAINT "FK_plat_backups_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_backups_sched_id" FOREIGN KEY ("schedule_id") REFERENCES "platform_backup_schedules"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_backups_gym_status" ON "platform_backups" ("gym_id", "status")`,
    );
  }

  /** Drops backups, backup schedules, and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_backups"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_backup_schedules"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_backup_status_enum"`);
  }
}
