// RESPONSIBILITY: Creates TENANT_DB.tenant_staff_permission_overrides table for per-staff RBAC overrides (Rules 24, 39A, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE forward migration after staff table.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. All constraint/index names <= 63 bytes (Rule 100). */
export class AdminSecurityPermsCreateStaffPermOverridesTable1766480880000 implements MigrationInterface {
  name = 'AdminSecurityPermsCreateStaffPermOverridesTable1766480880000';

  /** Creates tenant_staff_permission_overrides with same-DB FK to staff(id) and partial unique key. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "tenant_staff_permission_overrides" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "staff_id" uuid NOT NULL,
        "permission_key" varchar(80) NOT NULL,
        "is_allowed" boolean NOT NULL DEFAULT true,
        "updated_by" varchar(128) NOT NULL,
        CONSTRAINT "PK_tenant_staff_perm_overrides" PRIMARY KEY ("id"),
        CONSTRAINT "FK_staff_po_staff_staff_id" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_tenant_spo_gym_staff_perm" ON "tenant_staff_permission_overrides" ("gym_id", "staff_id", "permission_key") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_tenant_spo_gym_staff_act" ON "tenant_staff_permission_overrides" ("gym_id", "staff_id") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops tenant_staff_permission_overrides cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "tenant_staff_permission_overrides"`);
  }
}
