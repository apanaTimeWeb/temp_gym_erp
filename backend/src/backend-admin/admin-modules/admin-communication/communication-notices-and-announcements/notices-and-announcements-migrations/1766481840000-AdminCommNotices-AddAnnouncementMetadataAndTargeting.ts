// RESPONSIBILITY: Additive forward migration adding priority, status, audience, branch targeting, expiry, pin, view/ack counts, creator metadata, CHECKs, and covering/GIN indexes to TENANT_DB.announcements (Rules 24, 39A, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479380000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminCommNoticesAddAnnouncementMetadataAndTargeting1766481840000
  implements MigrationInterface
{
  name = 'AdminCommNoticesAddAnnouncementMetadataAndTargeting1766481840000';

  /** Adds typed targeting/metadata columns, CHECK invariants (blocking cross-gym MANAGERS), and list/GIN indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "announcements"
        ADD COLUMN IF NOT EXISTS "priority" varchar(16) NOT NULL DEFAULT 'MEDIUM',
        ADD COLUMN IF NOT EXISTS "status" varchar(16) NOT NULL DEFAULT 'ACTIVE',
        ADD COLUMN IF NOT EXISTS "audience" text[] NOT NULL DEFAULT ARRAY['ALL']::text[],
        ADD COLUMN IF NOT EXISTS "target_branch_ids" uuid[] NOT NULL DEFAULT ARRAY[]::uuid[],
        ADD COLUMN IF NOT EXISTS "expires_at" timestamptz NULL,
        ADD COLUMN IF NOT EXISTS "is_pinned" boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS "view_count" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "acknowledged_count" integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "created_by_user_id" uuid NULL,
        ADD COLUMN IF NOT EXISTS "created_by_name" varchar(120) NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "announcements"
        ADD CONSTRAINT "CHK_announcements_priority" CHECK ("priority" IN ('HIGH', 'MEDIUM', 'LOW')),
        ADD CONSTRAINT "CHK_announcements_status" CHECK ("status" IN ('ACTIVE', 'SCHEDULED', 'EXPIRED', 'DRAFT')),
        ADD CONSTRAINT "CHK_announcements_audience" CHECK (
          cardinality("audience") >= 1 AND "audience" <@ ARRAY['ALL', 'MEMBERS', 'TRAINERS', 'STAFF']::text[]
        ),
        ADD CONSTRAINT "CHK_announcements_dates" CHECK (
          "expires_at" IS NULL OR "published_at" IS NULL OR "expires_at" >= "published_at"
        ),
        ADD CONSTRAINT "CHK_announcements_counts_nn" CHECK ("view_count" >= 0 AND "acknowledged_count" >= 0)
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_announcements_gym_list" ON "announcements" ("gym_id", "is_pinned" DESC, "published_at" DESC, "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_announcements_gym_st_pri" ON "announcements" ("gym_id", "status", "priority") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_announcements_target_br" ON "announcements" USING GIN ("target_branch_ids") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_announcements_target_br"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_announcements_gym_st_pri"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_announcements_gym_list"`);

    await queryRunner.query(`
      ALTER TABLE "announcements"
        DROP CONSTRAINT IF EXISTS "CHK_announcements_counts_nn",
        DROP CONSTRAINT IF EXISTS "CHK_announcements_dates",
        DROP CONSTRAINT IF EXISTS "CHK_announcements_audience",
        DROP CONSTRAINT IF EXISTS "CHK_announcements_status",
        DROP CONSTRAINT IF EXISTS "CHK_announcements_priority"
    `);

    await queryRunner.query(`
      ALTER TABLE "announcements"
        DROP COLUMN IF EXISTS "created_by_name",
        DROP COLUMN IF EXISTS "created_by_user_id",
        DROP COLUMN IF EXISTS "acknowledged_count",
        DROP COLUMN IF EXISTS "view_count",
        DROP COLUMN IF EXISTS "is_pinned",
        DROP COLUMN IF EXISTS "expires_at",
        DROP COLUMN IF EXISTS "target_branch_ids",
        DROP COLUMN IF EXISTS "audience",
        DROP COLUMN IF EXISTS "status",
        DROP COLUMN IF EXISTS "priority"
    `);
  }
}
