// RESPONSIBILITY: Extends TENANT_DB.inquiries with pipeline fields, converted_member_id FK, and FOLLOW_UP enum value (Rules 24, 39B, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE for columns, index, and FK.
 * Note: PostgreSQL does not support dropping a single enum value in-place; down() drops added columns/FK/index cleanly
 * while preserving the enum label safely.
 */
export class ManagerInquiriesAddPipelineFieldsAndFollowUpStatus1766482500000
  implements MigrationInterface
{
  name = 'ManagerInquiriesAddPipelineFieldsAndFollowUpStatus1766482500000';

  /** Adds FOLLOW_UP status value, interest/notes/follow_up_logs/converted_member_id columns, FK, and query index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "inquiries_status_enum" ADD VALUE IF NOT EXISTS 'FOLLOW_UP'`,
    );

    await queryRunner.query(`
      ALTER TABLE "inquiries"
        ADD COLUMN IF NOT EXISTS "interest" varchar(120) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "notes" varchar(2000) NULL,
        ADD COLUMN IF NOT EXISTS "follow_up_logs" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS "converted_member_id" uuid NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "inquiries"
        ADD CONSTRAINT "FK_inquiries_members_conv_mem_id"
        FOREIGN KEY ("converted_member_id") REFERENCES "members"("id") ON DELETE RESTRICT
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_inquiries_gym_br_created" ON "inquiries" ("gym_id", "branch_id", "created_at")`,
    );
  }

  /** Reverts added index, FK constraint, and columns (PostgreSQL retains enum value safely). */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inquiries_gym_br_created"`);
    await queryRunner.query(
      `ALTER TABLE "inquiries" DROP CONSTRAINT IF EXISTS "FK_inquiries_members_conv_mem_id"`,
    );
    await queryRunner.query(`
      ALTER TABLE "inquiries"
        DROP COLUMN IF EXISTS "converted_member_id",
        DROP COLUMN IF EXISTS "follow_up_logs",
        DROP COLUMN IF EXISTS "notes",
        DROP COLUMN IF EXISTS "interest"
    `);
  }
}
