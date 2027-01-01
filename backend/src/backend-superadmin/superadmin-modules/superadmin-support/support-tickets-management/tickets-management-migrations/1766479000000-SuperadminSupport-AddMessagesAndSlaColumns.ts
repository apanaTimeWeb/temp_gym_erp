// RESPONSIBILITY: Forward additive migration adding NORMAL/CRITICAL priorities, SLA/attachment columns, and platform_support_ticket_messages (Rules 15, 16, 39A).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible columns/table migration (1766478100000 untouched).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE (PostgreSQL enum values retained on down). */
export class SuperadminSupportAddMessagesAndSlaColumns1766479000000 implements MigrationInterface {
  name = 'SuperadminSupportAddMessagesAndSlaColumns1766479000000';

  /** Extends priority enum, adds SLA/reporter columns, and creates immutable ticket messages table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "plat_tkt_priority_enum" ADD VALUE IF NOT EXISTS 'NORMAL'`);
    await queryRunner.query(
      `ALTER TYPE "plat_tkt_priority_enum" ADD VALUE IF NOT EXISTS 'CRITICAL'`,
    );

    await queryRunner.query(`
      ALTER TABLE "platform_support_tickets"
        ADD COLUMN "reporter_email" varchar(254) NULL,
        ADD COLUMN "sla_deadline_at" timestamptz NULL,
        ADD COLUMN "first_response_at" timestamptz NULL,
        ADD COLUMN "resolution_time_minutes" integer NULL,
        ADD COLUMN "attachments_json" jsonb NOT NULL DEFAULT '[]'::jsonb
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_support_tickets"
        ADD CONSTRAINT "CHK_plat_tickets_res_time_nn"
          CHECK ("resolution_time_minutes" IS NULL OR "resolution_time_minutes" >= 0)
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_plat_tickets_status_created"
        ON "platform_support_tickets" ("status", "created_at" DESC)
        WHERE "deleted_at" IS NULL
    `);

    await queryRunner.query(`
      CREATE TABLE "platform_support_ticket_messages" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "ticket_id" uuid NOT NULL,
        "sender_id" uuid NULL,
        "sender_name" varchar(120) NOT NULL,
        "sender_role" varchar(20) NOT NULL,
        "content" text NOT NULL,
        "is_internal_note" boolean NOT NULL DEFAULT false,
        "attachments_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
        CONSTRAINT "PK_platform_support_ticket_messages" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_tkt_msgs_ticket_id" FOREIGN KEY ("ticket_id") REFERENCES "platform_support_tickets"("id") ON DELETE CASCADE,
        CONSTRAINT "CHK_plat_tkt_msgs_sender_role" CHECK ("sender_role" IN ('TENANT', 'SUPERADMIN', 'SYSTEM', 'ADMIN', 'MANAGER'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_plat_tkt_msgs_ticket_created"
        ON "platform_support_ticket_messages" ("ticket_id", "created_at" ASC)
    `);
  }

  /** Drops child messages table, index, check constraint, and additive columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_support_ticket_messages"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_tickets_status_created"`);
    await queryRunner.query(`
      ALTER TABLE "platform_support_tickets"
        DROP CONSTRAINT IF EXISTS "CHK_plat_tickets_res_time_nn"
    `);
    await queryRunner.query(`
      ALTER TABLE "platform_support_tickets"
        DROP COLUMN IF EXISTS "attachments_json",
        DROP COLUMN IF EXISTS "resolution_time_minutes",
        DROP COLUMN IF EXISTS "first_response_at",
        DROP COLUMN IF EXISTS "sla_deadline_at",
        DROP COLUMN IF EXISTS "reporter_email"
    `);
  }
}
