// RESPONSIBILITY: Creates MASTER_DB.platform_support_tickets with FKs to platform_gyms and users (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminSupportCreateSupportTicketsTable1766478100000 implements MigrationInterface {
  name = 'SuperadminSupportCreateSupportTicketsTable1766478100000';

  /** Creates platform_support_tickets table and status indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_tkt_priority_enum" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT')`,
    );
    await queryRunner.query(
      `CREATE TYPE "plat_tkt_status_enum" AS ENUM ('OPEN', 'IN_PROGRESS', 'WAITING', 'RESOLVED', 'CLOSED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_support_tickets" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "subject" varchar(200) NOT NULL,
        "description" text NULL,
        "priority" "plat_tkt_priority_enum" NOT NULL DEFAULT 'MEDIUM',
        "status" "plat_tkt_status_enum" NOT NULL DEFAULT 'OPEN',
        "assigned_user_id" uuid NULL,
        "resolved_at" timestamptz NULL,
        CONSTRAINT "PK_platform_support_tickets" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_tickets_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_tickets_users_user_id" FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_tickets_gym_status" ON "platform_support_tickets" ("gym_id", "status")`,
    );
  }

  /** Drops platform_support_tickets table and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_support_tickets"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_tkt_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_tkt_priority_enum"`);
  }
}
