// RESPONSIBILITY: Creates TENANT_DB.data_export_requests table (Rules 24, 60, 100, 110).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminDataExportCreateExportRequestsTable1766479560000 implements MigrationInterface {
  name = 'AdminDataExportCreateExportRequestsTable1766479560000';

  /** Creates data_export_requests table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "data_export_status_enum" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'EXPIRED', 'FAILED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "data_export_requests" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "requested_by_user_id" uuid NOT NULL,
        "export_type" varchar(64) NOT NULL,
        "object_key" varchar(255) NULL,
        "status" "data_export_status_enum" NOT NULL DEFAULT 'PENDING',
        "expires_at" timestamptz NOT NULL,
        CONSTRAINT "PK_data_export_requests" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_data_export_gym_status" ON "data_export_requests" ("gym_id", "status")`,
    );
  }

  /** Drops data_export_requests table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "data_export_requests"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "data_export_status_enum"`);
  }
}
