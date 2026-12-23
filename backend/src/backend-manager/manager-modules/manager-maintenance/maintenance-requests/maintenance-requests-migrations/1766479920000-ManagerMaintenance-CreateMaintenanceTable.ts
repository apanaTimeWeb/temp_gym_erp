// RESPONSIBILITY: Creates TENANT_DB.maintenance_requests table with FK to branches (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerMaintenanceCreateMaintenanceTable1766479920000 implements MigrationInterface {
  name = 'ManagerMaintenanceCreateMaintenanceTable1766479920000';

  /** Creates maintenance_requests table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "maint_req_priority_enum" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "maint_req_status_enum" AS ENUM ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "maintenance_requests" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "equipment_name" varchar(140) NOT NULL,
        "issue_summary" varchar(300) NOT NULL,
        "priority" "maint_req_priority_enum" NOT NULL DEFAULT 'MEDIUM',
        "status" "maint_req_status_enum" NOT NULL DEFAULT 'OPEN',
        CONSTRAINT "PK_maintenance_requests" PRIMARY KEY ("id"),
        CONSTRAINT "FK_maint_req_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops maintenance_requests table and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "maintenance_requests"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "maint_req_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "maint_req_priority_enum"`);
  }
}
