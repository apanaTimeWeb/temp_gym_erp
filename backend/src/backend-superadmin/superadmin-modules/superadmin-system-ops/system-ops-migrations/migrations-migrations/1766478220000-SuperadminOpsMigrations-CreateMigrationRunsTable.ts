// RESPONSIBILITY: Creates MASTER_DB.platform_tenant_migration_runs immutable rollout ledger (Rules 24, 39, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminOpsMigrationsCreateMigrationRunsTable1766478220000 implements MigrationInterface {
  name = 'SuperadminOpsMigrationsCreateMigrationRunsTable1766478220000';

  /** Creates platform_tenant_migration_runs table with FK to platform_gyms. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_mig_run_status_enum" AS ENUM ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_tenant_migration_runs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "gym_id" uuid NOT NULL,
        "from_version" varchar(32) NULL,
        "to_version" varchar(32) NOT NULL,
        "status" "plat_mig_run_status_enum" NOT NULL DEFAULT 'PENDING',
        "error_summary" text NULL,
        "finished_at" timestamptz NULL,
        CONSTRAINT "PK_plat_tenant_migration_runs" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_mig_runs_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_mig_runs_gym_status" ON "platform_tenant_migration_runs" ("gym_id", "status")`,
    );
  }

  /** Drops platform_tenant_migration_runs table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_tenant_migration_runs"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_mig_run_status_enum"`);
  }
}
