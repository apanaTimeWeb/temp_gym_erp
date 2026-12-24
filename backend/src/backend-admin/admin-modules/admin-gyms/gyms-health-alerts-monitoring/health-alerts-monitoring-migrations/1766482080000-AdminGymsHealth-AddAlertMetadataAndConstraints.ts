// RESPONSIBILITY: Additive forward migration adding alert metadata, CHECK invariants, and gym-scoped indexes to TENANT_DB.gym_health_alerts (Rules 24, 39A, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479620000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminGymsHealthAddAlertMetadataAndConstraints1766482080000
  implements MigrationInterface
{
  name = 'AdminGymsHealthAddAlertMetadataAndConstraints1766482080000';

  /** Adds additive alert type, metric/threshold display labels, action key, detected_at, dismissed_by_user_id, CHECKs, and gym-scoped indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "gym_health_alerts"
        ADD COLUMN IF NOT EXISTS "alert_type" varchar(48) NOT NULL DEFAULT 'OPERATIONAL',
        ADD COLUMN IF NOT EXISTS "metric_label" varchar(120) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "threshold_label" varchar(120) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "action_key" varchar(64) NOT NULL DEFAULT 'view_details',
        ADD COLUMN IF NOT EXISTS "detected_at" timestamptz NOT NULL DEFAULT now(),
        ADD COLUMN IF NOT EXISTS "dismissed_by_user_id" uuid NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "gym_health_alerts"
        ADD CONSTRAINT "CHK_health_alerts_title" CHECK (char_length(btrim("title")) > 0),
        ADD CONSTRAINT "CHK_health_alerts_type" CHECK (char_length(btrim("alert_type")) > 0),
        ADD CONSTRAINT "CHK_health_alerts_resolved" CHECK (
          ("status" <> 'RESOLVED') OR ("resolved_at" IS NOT NULL)
        )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_health_alerts_gym_status_sev" ON "gym_health_alerts" ("gym_id", "status", "severity", "detected_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_health_alerts_gym_br_dt" ON "gym_health_alerts" ("gym_id", "branch_id", "detected_at" DESC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_health_alerts_gym_br_dt"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_health_alerts_gym_status_sev"`);

    await queryRunner.query(`
      ALTER TABLE "gym_health_alerts"
        DROP CONSTRAINT IF EXISTS "CHK_health_alerts_resolved",
        DROP CONSTRAINT IF EXISTS "CHK_health_alerts_type",
        DROP CONSTRAINT IF EXISTS "CHK_health_alerts_title"
    `);

    await queryRunner.query(`
      ALTER TABLE "gym_health_alerts"
        DROP COLUMN IF EXISTS "dismissed_by_user_id",
        DROP COLUMN IF EXISTS "detected_at",
        DROP COLUMN IF EXISTS "action_key",
        DROP COLUMN IF EXISTS "threshold_label",
        DROP COLUMN IF EXISTS "metric_label",
        DROP COLUMN IF EXISTS "alert_type"
    `);
  }
}
