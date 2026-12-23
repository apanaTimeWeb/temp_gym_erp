// RESPONSIBILITY: Creates MASTER_DB.platform_superadmin_profiles (Rules 24, 39A, 60, 66, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE DDL with explicit <=63-byte constraints.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * Creates dedicated preference extension table so MASTER_DB.users remains solely owned by auth-login (Rule 39A).
 */
export class SuperadminAccountProfileCreateProfileTable1766478280000 implements MigrationInterface {
  name = 'SuperadminAccountProfileCreateProfileTable1766478280000';

  /** Creates platform_superadmin_profiles table, user FK, partial unique index, and language check constraint. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_superadmin_profiles" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "user_id" uuid NOT NULL,
        "timezone" varchar(64) NOT NULL DEFAULT 'Asia/Kolkata',
        "language" varchar(8) NOT NULL DEFAULT 'en',
        "avatar_url" text NULL,
        CONSTRAINT "PK_platform_superadmin_profiles" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_sa_prof_users_uid" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_plat_sa_prof_lang" CHECK ("language" IN ('en', 'hi'))
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_sa_prof_user_active" ON "platform_superadmin_profiles" ("user_id") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops platform_superadmin_profiles cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_superadmin_profiles"`);
  }
}
