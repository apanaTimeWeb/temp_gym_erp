// RESPONSIBILITY: Creates platform_roles, platform_permissions, platform_role_permissions, and platform_team_alert_preferences (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * All PK_, FK_, UQ_ constraint names explicitly named and <= 63 bytes (Rule 100).
 */
export class SuperadminTeamCreateRbacAndAlertTables1766477200000 implements MigrationInterface {
  name = 'SuperadminTeamCreateRbacAndAlertTables1766477200000';

  /** Creates RBAC catalog tables and durable alert preference table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_roles" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "code" varchar(40) NOT NULL,
        "name" varchar(100) NOT NULL,
        "scope" varchar(40) NOT NULL,
        "is_system" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_platform_roles" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_roles_code_active" ON "platform_roles" ("code") WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_permissions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "permission_key" varchar(80) NOT NULL,
        "description" varchar(200) NOT NULL,
        CONSTRAINT "PK_platform_permissions" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_perms_key_active" ON "platform_permissions" ("permission_key") WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_role_permissions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "role_id" uuid NOT NULL,
        "permission_id" uuid NOT NULL,
        CONSTRAINT "PK_platform_role_permissions" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_plat_rp_role_perm" UNIQUE ("role_id", "permission_id"),
        CONSTRAINT "FK_plat_rp_roles_role_id" FOREIGN KEY ("role_id") REFERENCES "platform_roles"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_rp_perms_perm_id" FOREIGN KEY ("permission_id") REFERENCES "platform_permissions"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "platform_team_alert_preferences" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "name" varchar(120) NOT NULL,
        "channel" varchar(40) NOT NULL,
        "threshold" varchar(80) NOT NULL,
        "enabled" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_plat_team_alert_prefs" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_team_alert_name_active" ON "platform_team_alert_preferences" ("name") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops alert preferences and RBAC catalog tables in dependency order. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_team_alert_preferences"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_role_permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_roles"`);
  }
}
