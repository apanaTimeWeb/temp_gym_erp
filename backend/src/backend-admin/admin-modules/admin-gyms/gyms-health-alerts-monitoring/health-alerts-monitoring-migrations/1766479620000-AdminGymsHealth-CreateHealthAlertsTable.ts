// RESPONSIBILITY: Creates TENANT_DB.gym_health_alerts table with FK to branches (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminGymsHealthCreateHealthAlertsTable1766479620000 implements MigrationInterface {
  name = 'AdminGymsHealthCreateHealthAlertsTable1766479620000';

  /** Creates gym_health_alerts table and status index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "gym_health_alert_sev_enum" AS ENUM ('INFO', 'WARNING', 'CRITICAL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "gym_health_alert_status_enum" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "gym_health_alerts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "title" varchar(160) NOT NULL,
        "message" varchar(500) NOT NULL,
        "severity" "gym_health_alert_sev_enum" NOT NULL DEFAULT 'WARNING',
        "status" "gym_health_alert_status_enum" NOT NULL DEFAULT 'OPEN',
        "resolved_at" timestamptz NULL,
        CONSTRAINT "PK_gym_health_alerts" PRIMARY KEY ("id"),
        CONSTRAINT "FK_health_alerts_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_health_alerts_br_status" ON "gym_health_alerts" ("branch_id", "status")`,
    );
  }

  /** Drops gym_health_alerts table and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "gym_health_alerts"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "gym_health_alert_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "gym_health_alert_sev_enum"`);
  }
}
