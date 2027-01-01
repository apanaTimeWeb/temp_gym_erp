// RESPONSIBILITY: Additive forward migration adding export format, date range, preset, completion/failure metadata, CHECK constraints, and user/expiry indexes to TENANT_DB.data_export_requests (Rules 24, 39A, 60, 100, 110).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479560000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminDataExportAddRequestMetadataAndConstraints1766482020000
  implements MigrationInterface
{
  name = 'AdminDataExportAddRequestMetadataAndConstraints1766482020000';

  /** Adds additive export job metadata, CHECK invariants, and user/expiry cleanup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "data_export_requests"
        ADD COLUMN IF NOT EXISTS "export_format" varchar(16) NOT NULL DEFAULT 'CSV',
        ADD COLUMN IF NOT EXISTS "from_date" date NULL,
        ADD COLUMN IF NOT EXISTS "to_date" date NULL,
        ADD COLUMN IF NOT EXISTS "preset_id" varchar(40) NULL,
        ADD COLUMN IF NOT EXISTS "failure_code" varchar(64) NULL,
        ADD COLUMN IF NOT EXISTS "completed_at" timestamptz NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "data_export_requests"
        ADD CONSTRAINT "CHK_data_export_fmt" CHECK ("export_format" IN ('CSV', 'XLSX', 'PDF')),
        ADD CONSTRAINT "CHK_data_export_type" CHECK (
          "export_type" IN ('MEMBERS', 'PAYMENTS', 'ATTENDANCE', 'STAFF', 'FULL_REPORT')
        ),
        ADD CONSTRAINT "CHK_data_export_dates" CHECK (
          "from_date" IS NULL OR "to_date" IS NULL OR "to_date" >= "from_date"
        )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_data_export_gym_user_dt" ON "data_export_requests" ("gym_id", "requested_by_user_id", "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_data_export_expires" ON "data_export_requests" ("expires_at") WHERE "status" IN ('PENDING', 'PROCESSING', 'COMPLETED') AND "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_data_export_expires"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_data_export_gym_user_dt"`);

    await queryRunner.query(`
      ALTER TABLE "data_export_requests"
        DROP CONSTRAINT IF EXISTS "CHK_data_export_dates",
        DROP CONSTRAINT IF EXISTS "CHK_data_export_type",
        DROP CONSTRAINT IF EXISTS "CHK_data_export_fmt"
    `);

    await queryRunner.query(`
      ALTER TABLE "data_export_requests"
        DROP COLUMN IF EXISTS "completed_at",
        DROP COLUMN IF EXISTS "failure_code",
        DROP COLUMN IF EXISTS "preset_id",
        DROP COLUMN IF EXISTS "to_date",
        DROP COLUMN IF EXISTS "from_date",
        DROP COLUMN IF EXISTS "export_format"
    `);
  }
}
