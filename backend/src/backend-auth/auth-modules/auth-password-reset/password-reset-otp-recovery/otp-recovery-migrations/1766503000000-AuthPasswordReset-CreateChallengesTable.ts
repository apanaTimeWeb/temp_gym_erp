// RESPONSIBILITY: Additive reversible MASTER_DB migration creating auth_password_reset_challenges for durable OTP persistence (Rules 24, 24A, 39A, 60).
import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Creates MASTER_DB.auth_password_reset_challenges replacing RAM-only OTP maps. */
export class AuthPasswordResetCreateChallengesTable1766503000000 implements MigrationInterface {
  name = 'AuthPasswordResetCreateChallengesTable1766503000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "auth_password_reset_challenges" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "email_hash" character varying(64) NOT NULL,
        "otp_hash" character varying(64),
        "reset_token_hash" character varying(64),
        "attempts" integer NOT NULL DEFAULT 0,
        "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "consumed_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_auth_password_reset_challenges" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_auth_pw_reset_challenges_attempts" CHECK ("attempts" >= 0),
        CONSTRAINT "FK_auth_pw_reset_challenges_users_user_id"
          FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_auth_pw_reset_challenges_email_hash" ON "auth_password_reset_challenges" ("email_hash") WHERE "consumed_at" IS NULL AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_auth_pw_reset_challenges_user_id" ON "auth_password_reset_challenges" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_auth_pw_reset_challenges_expires_at" ON "auth_password_reset_challenges" ("expires_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_auth_pw_reset_challenges_expires_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_auth_pw_reset_challenges_user_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_auth_pw_reset_challenges_email_hash"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "auth_password_reset_challenges"`);
  }
}
