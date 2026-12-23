// RESPONSIBILITY: Creates TENANT_DB.support_tickets table with FK to branches (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerSupportCreateSupportTicketsTable1766480040000 implements MigrationInterface {
  name = 'ManagerSupportCreateSupportTicketsTable1766480040000';

  /** Creates support_tickets table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "support_tkt_priority_enum" AS ENUM ('LOW', 'MEDIUM', 'HIGH')`,
    );
    await queryRunner.query(
      `CREATE TYPE "support_tkt_status_enum" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "support_tickets" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "subject" varchar(200) NOT NULL,
        "body" text NULL,
        "priority" "support_tkt_priority_enum" NOT NULL DEFAULT 'MEDIUM',
        "status" "support_tkt_status_enum" NOT NULL DEFAULT 'OPEN',
        CONSTRAINT "PK_support_tickets" PRIMARY KEY ("id"),
        CONSTRAINT "FK_support_tkt_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops support_tickets table and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "support_tickets"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "support_tkt_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "support_tkt_priority_enum"`);
  }
}
