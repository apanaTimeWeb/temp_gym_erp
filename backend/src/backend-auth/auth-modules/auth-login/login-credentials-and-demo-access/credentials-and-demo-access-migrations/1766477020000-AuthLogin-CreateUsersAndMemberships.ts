// RESPONSIBILITY: Creates MASTER_DB.users and MASTER_DB.auth_user_tenant_memberships (Rules 24, 39, 60, 66, 95, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE DDL (FK to platform_gyms deferred to Wave 2).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * All constraint & index names explicitly named and <= 63 bytes (Rule 100).
 */
export class AuthLoginCreateUsersAndMemberships1766477020000 implements MigrationInterface {
  name = 'AuthLoginCreateUsersAndMemberships1766477020000';

  /** Creates auth_user_role_enum, users, and auth_user_tenant_memberships with partial unique email index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "auth_user_role_enum" AS ENUM ('SUPERADMIN', 'ADMIN', 'MANAGER', 'TRAINER')`,
    );

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "email" varchar(254) NOT NULL,
        "password_hash" varchar(255) NOT NULL,
        "full_name" varchar(120) NOT NULL,
        "phone" varchar(20) NULL,
        "mfa_enabled" boolean NOT NULL DEFAULT false,
        "mfa_secret_encrypted" text NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_users_email_active" ON "users" ("email") WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "auth_user_tenant_memberships" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "user_id" uuid NOT NULL,
        "gym_id" uuid NULL,
        "branch_id" uuid NULL,
        "role" "auth_user_role_enum" NOT NULL,
        "perm_version" integer NOT NULL DEFAULT 1,
        "is_primary" boolean NOT NULL DEFAULT false,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_auth_user_tenant_memberships" PRIMARY KEY ("id"),
        CONSTRAINT "FK_auth_utm_users_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_auth_utm_user_id" ON "auth_user_tenant_memberships" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_auth_utm_gym_id" ON "auth_user_tenant_memberships" ("gym_id")`,
    );
  }

  /** Drops auth_user_tenant_memberships, users, and auth_user_role_enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "auth_user_tenant_memberships"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "auth_user_role_enum"`);
  }
}
