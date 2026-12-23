// RESPONSIBILITY: Creates TENANT_DB.branches root table (Rules 0G, 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminGymsBranchesCreateBranchesTable1766478300000 implements MigrationInterface {
  name = 'AdminGymsBranchesCreateBranchesTable1766478300000';

  /** Creates branches table with partial unique (gym_id, code) index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "branches" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "code" varchar(32) NOT NULL,
        "name" varchar(120) NOT NULL,
        "phone" varchar(20) NULL,
        "email" varchar(254) NULL,
        "address" varchar(300) NULL,
        "city" varchar(120) NULL,
        "state" varchar(120) NULL,
        "timezone" varchar(64) NOT NULL DEFAULT 'Asia/Kolkata',
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "is_primary" boolean NOT NULL DEFAULT false,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_branches" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_branches_gym_code_active" ON "branches" ("gym_id", "code") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops branches table cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "branches"`);
  }
}
