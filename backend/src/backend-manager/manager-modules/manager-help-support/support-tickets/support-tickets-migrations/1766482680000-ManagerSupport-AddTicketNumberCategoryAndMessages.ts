// RESPONSIBILITY: Extends TENANT_DB.support_tickets with ticket_number, category, messages, URGENT priority, actor ref, and indexes (Rules 24, 39B, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE for columns and indexes.
 * Note: PostgreSQL does not support dropping a single enum value in-place; down() drops added indexes
 * and columns cleanly while retaining the 'URGENT' priority label safely.
 */
export class ManagerSupportAddTicketNumberCategoryAndMessages1766482680000
  implements MigrationInterface
{
  name = 'ManagerSupportAddTicketNumberCategoryAndMessages1766482680000';

  /** Adds URGENT priority value, ticket_number/category/messages/created_by_id/resolved_at columns, unique & lookup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "support_tkt_priority_enum" ADD VALUE IF NOT EXISTS 'URGENT'`,
    );

    await queryRunner.query(`
      ALTER TABLE "support_tickets"
        ADD COLUMN IF NOT EXISTS "ticket_number" varchar(32) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "category" varchar(64) NOT NULL DEFAULT 'General Inquiry',
        ADD COLUMN IF NOT EXISTS "messages" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS "created_by_id" uuid NULL,
        ADD COLUMN IF NOT EXISTS "resolved_at" timestamptz NULL
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_support_tkt_gym_num" ON "support_tickets" ("gym_id", "ticket_number") WHERE "deleted_at" IS NULL AND "ticket_number" <> ''`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_support_tkt_gym_br_status" ON "support_tickets" ("gym_id", "branch_id", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_support_tkt_gym_br_cat" ON "support_tickets" ("gym_id", "branch_id", "category")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_support_tkt_gym_br_upd" ON "support_tickets" ("gym_id", "branch_id", "updated_at")`,
    );
  }

  /** Reverts added indexes and columns (PostgreSQL retains URGENT priority label safely). */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_support_tkt_gym_br_upd"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_support_tkt_gym_br_cat"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_support_tkt_gym_br_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_support_tkt_gym_num"`);
    await queryRunner.query(`
      ALTER TABLE "support_tickets"
        DROP COLUMN IF EXISTS "resolved_at",
        DROP COLUMN IF EXISTS "created_by_id",
        DROP COLUMN IF EXISTS "messages",
        DROP COLUMN IF EXISTS "category",
        DROP COLUMN IF EXISTS "ticket_number"
    `);
  }
}
