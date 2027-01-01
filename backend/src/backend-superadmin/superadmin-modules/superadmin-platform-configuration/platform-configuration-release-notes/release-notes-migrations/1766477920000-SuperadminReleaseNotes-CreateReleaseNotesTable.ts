// RESPONSIBILITY: Creates MASTER_DB.platform_release_notes with partial unique version index (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminReleaseNotesCreateReleaseNotesTable1766477920000 implements MigrationInterface {
  name = 'SuperadminReleaseNotesCreateReleaseNotesTable1766477920000';

  /** Creates platform_release_notes table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_release_notes" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "version" varchar(32) NOT NULL,
        "title" varchar(160) NOT NULL,
        "body" text NOT NULL,
        "published_at" timestamptz NULL,
        CONSTRAINT "PK_platform_release_notes" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_rel_notes_ver_active" ON "platform_release_notes" ("version") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops platform_release_notes table cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_release_notes"`);
  }
}
