// RESPONSIBILITY: Additive forward migration adding scope, assigned branches, actor label, is_active, history, CHECKs, and active-ban unique index to member_blacklist_entries (Rules 24, 39A, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766478600000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminMembersBlacklistAddScopeAndHistoryColumns1766481060000
  implements MigrationInterface
{
  name = 'AdminMembersBlacklistAddScopeAndHistoryColumns1766481060000';

  /** Adds scope enum, branch array, active flag, audit history, CHECKs, and unique/GIN indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "mem_blacklist_scope_enum" AS ENUM ('GLOBAL', 'SPECIFIC')`,
    );

    await queryRunner.query(`
      ALTER TABLE "member_blacklist_entries"
        ADD COLUMN IF NOT EXISTS "scope" "mem_blacklist_scope_enum" NOT NULL DEFAULT 'SPECIFIC',
        ADD COLUMN IF NOT EXISTS "assigned_branch_ids" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS "blacklisted_by_label" varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS "is_active" boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS "history" jsonb NOT NULL DEFAULT '[]'::jsonb
    `);

    await queryRunner.query(`
      ALTER TABLE "member_blacklist_entries"
        ADD CONSTRAINT "CHK_mem_blacklist_reason_len" CHECK (char_length(btrim("reason")) >= 10),
        ADD CONSTRAINT "CHK_mem_blacklist_active_sync" CHECK (
          ("is_active" = true AND "lifted_at" IS NULL) OR
          ("is_active" = false AND "lifted_at" IS NOT NULL)
        ),
        ADD CONSTRAINT "CHK_mem_blacklist_branches_arr" CHECK (jsonb_typeof("assigned_branch_ids") = 'array'),
        ADD CONSTRAINT "CHK_mem_blacklist_history_arr" CHECK (jsonb_typeof("history") = 'array')
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_mem_blacklist_mem_active" ON "member_blacklist_entries" ("gym_id", "member_id") WHERE "deleted_at" IS NULL AND "is_active" = true`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_mem_blacklist_gym_scope" ON "member_blacklist_entries" ("gym_id", "is_active", "scope", "created_at") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_mem_blacklist_branches_gin" ON "member_blacklist_entries" USING gin ("assigned_branch_ids")`,
    );
  }

  /** Reverts additive columns, constraints, indexes, and enum type cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_mem_blacklist_branches_gin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_mem_blacklist_gym_scope"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_mem_blacklist_mem_active"`);

    await queryRunner.query(`
      ALTER TABLE "member_blacklist_entries"
        DROP CONSTRAINT IF EXISTS "CHK_mem_blacklist_history_arr",
        DROP CONSTRAINT IF EXISTS "CHK_mem_blacklist_branches_arr",
        DROP CONSTRAINT IF EXISTS "CHK_mem_blacklist_active_sync",
        DROP CONSTRAINT IF EXISTS "CHK_mem_blacklist_reason_len"
    `);

    await queryRunner.query(`
      ALTER TABLE "member_blacklist_entries"
        DROP COLUMN IF EXISTS "history",
        DROP COLUMN IF EXISTS "is_active",
        DROP COLUMN IF EXISTS "blacklisted_by_label",
        DROP COLUMN IF EXISTS "assigned_branch_ids",
        DROP COLUMN IF EXISTS "scope"
    `);

    await queryRunner.query(`DROP TYPE IF EXISTS "mem_blacklist_scope_enum"`);
  }
}
