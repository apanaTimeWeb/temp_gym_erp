// RESPONSIBILITY: Creates TENANT_DB.tenant_role_permission_overrides table (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminSecurityPermsCreatePermOverridesTable1766478420000 implements MigrationInterface {
  name = 'AdminSecurityPermsCreatePermOverridesTable1766478420000';

  /** Creates tenant_role_permission_overrides with unique role+perm index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "tenant_role_permission_overrides" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "role_code" varchar(40) NOT NULL,
        "permission_key" varchar(80) NOT NULL,
        "is_allowed" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_tenant_role_perm_overrides" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_tenant_rpo_gym_role_perm" ON "tenant_role_permission_overrides" ("gym_id", "role_code", "permission_key") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops tenant_role_permission_overrides cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "tenant_role_permission_overrides"`);
  }
}
