// RESPONSIBILITY: Creates MASTER_DB.auth_device_sessions, auth_refresh_tokens, and auth_push_devices (Rules 24, 52, 60, 66, 100, 123).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE DDL.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * Every PK_, FK_, UQ_, IDX_ constraint is explicitly named and <= 63 bytes (Rule 100).
 */
export class AuthSessionCreateSessionTables1766477080000 implements MigrationInterface {
  name = 'AuthSessionCreateSessionTables1766477080000';

  /** Creates session, refresh-token, and push-device tables with same-DB foreign keys. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "auth_device_sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "user_id" uuid NOT NULL,
        "device_label" varchar(120) NULL,
        "platform" varchar(20) NOT NULL DEFAULT 'WEB',
        "app_version" varchar(40) NULL,
        "ip_address" varchar(64) NULL,
        "revoked_at" timestamptz NULL,
        CONSTRAINT "PK_auth_device_sessions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_auth_dev_sess_users_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_auth_dev_sess_user_id" ON "auth_device_sessions" ("user_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE "auth_refresh_tokens" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "session_id" uuid NOT NULL,
        "token_family_id" uuid NOT NULL,
        "token_hash" varchar(64) NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "rotated_at" timestamptz NULL,
        "reused_at" timestamptz NULL,
        CONSTRAINT "PK_auth_refresh_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_auth_ref_tok_token_hash" UNIQUE ("token_hash"),
        CONSTRAINT "FK_auth_ref_tok_dev_sess_session_id" FOREIGN KEY ("session_id") REFERENCES "auth_device_sessions"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_auth_ref_tok_session_id" ON "auth_refresh_tokens" ("session_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_auth_ref_tok_family_id" ON "auth_refresh_tokens" ("token_family_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE "auth_push_devices" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "user_id" uuid NOT NULL,
        "session_id" uuid NOT NULL,
        "gym_id" uuid NULL,
        "platform" varchar(20) NOT NULL,
        "app_version" varchar(40) NULL,
        "push_token" text NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_auth_push_devices" PRIMARY KEY ("id"),
        CONSTRAINT "FK_auth_push_users_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_auth_push_dev_sess_session_id" FOREIGN KEY ("session_id") REFERENCES "auth_device_sessions"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_auth_push_user_active" ON "auth_push_devices" ("user_id", "is_active")`,
    );
  }

  /** Drops push-device, refresh-token, and session tables in dependency order. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "auth_push_devices"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "auth_refresh_tokens"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "auth_device_sessions"`);
  }
}
