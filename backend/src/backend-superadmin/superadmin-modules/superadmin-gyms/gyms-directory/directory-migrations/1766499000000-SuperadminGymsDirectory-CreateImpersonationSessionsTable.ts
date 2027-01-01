// RESPONSIBILITY: Creates MASTER_DB.platform_impersonation_sessions ledger for audited ghost-login sessions (BUG-0255, Rules 24, 39, 52, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> additive reversible migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * Every constraint/index name is explicitly bounded <= 63 bytes (Rule 100).
 */
export class SuperadminGymsDirectoryCreateImpersonationSessionsTable1766499000000
  implements MigrationInterface
{
  name = 'SuperadminGymsDirectoryCreateImpersonationSessionsTable1766499000000';

  /** Creates platform_impersonation_sessions table and scoped lookup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_impersonation_sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "superadmin_user_id" uuid NOT NULL,
        "superadmin_session_id" uuid NULL,
        "target_gym_id" uuid NOT NULL,
        "target_admin_user_id" uuid NOT NULL,
        "ghost_session_id" uuid NOT NULL,
        "reason" varchar(200) NULL,
        "started_at" timestamptz NOT NULL DEFAULT now(),
        "expires_at" timestamptz NOT NULL,
        "ended_at" timestamptz NULL,
        "exit_reason" varchar(200) NULL,
        "ip_address" varchar(64) NULL,
        CONSTRAINT "PK_plat_impersonation_sessions" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_plat_imp_ghost_session" UNIQUE ("ghost_session_id"),
        CONSTRAINT "FK_plat_imp_sa_user" FOREIGN KEY ("superadmin_user_id") REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_imp_target_gym" FOREIGN KEY ("target_gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_imp_target_admin" FOREIGN KEY ("target_admin_user_id") REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_imp_ghost_sess" FOREIGN KEY ("ghost_session_id") REFERENCES "auth_device_sessions"("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_plat_imp_expiry" CHECK ("expires_at" > "started_at")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_imp_sa_started" ON "platform_impersonation_sessions" ("superadmin_user_id", "started_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_imp_gym_started" ON "platform_impersonation_sessions" ("target_gym_id", "started_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_imp_active" ON "platform_impersonation_sessions" ("ghost_session_id") WHERE "ended_at" IS NULL`,
    );
  }

  /** Drops platform_impersonation_sessions cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_impersonation_sessions"`);
  }
}
