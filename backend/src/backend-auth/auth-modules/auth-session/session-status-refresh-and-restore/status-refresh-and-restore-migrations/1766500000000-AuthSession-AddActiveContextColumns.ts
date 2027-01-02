// RESPONSIBILITY: Adds nullable active context columns to MASTER_DB.auth_device_sessions so token refresh preserves switched gym/branch (Rules 24, 52, 60).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE DDL.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AuthSessionAddActiveContextColumns1766500000000 implements MigrationInterface {
  name = 'AuthSessionAddActiveContextColumns1766500000000';

  /** Adds active_gym_id, active_branch_id, and active_role columns to auth_device_sessions. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "auth_device_sessions" ADD COLUMN "active_gym_id" uuid NULL`);
    await queryRunner.query(`ALTER TABLE "auth_device_sessions" ADD COLUMN "active_branch_id" uuid NULL`);
    await queryRunner.query(`ALTER TABLE "auth_device_sessions" ADD COLUMN "active_role" varchar(32) NULL`);
    await queryRunner.query(
      `CREATE INDEX "IDX_auth_dev_sess_active_gym" ON "auth_device_sessions" ("active_gym_id") WHERE "active_gym_id" IS NOT NULL`,
    );
  }

  /** Reverts active context columns and index cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_auth_dev_sess_active_gym"`);
    await queryRunner.query(`ALTER TABLE "auth_device_sessions" DROP COLUMN IF EXISTS "active_role"`);
    await queryRunner.query(`ALTER TABLE "auth_device_sessions" DROP COLUMN IF EXISTS "active_branch_id"`);
    await queryRunner.query(`ALTER TABLE "auth_device_sessions" DROP COLUMN IF EXISTS "active_gym_id"`);
  }
}
