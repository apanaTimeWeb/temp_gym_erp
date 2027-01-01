// RESPONSIBILITY: Adds partial unique index enforcing case-insensitive trimmed plan name uniqueness among non-deleted plans (BUG-0338, Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive reversible migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBillingPlansAddUniqueActivePlanName1766499120000 implements MigrationInterface {
  name = 'SuperadminBillingPlansAddUniqueActivePlanName1766499120000';

  /** Creates partial unique index on LOWER(BTRIM(name)) for active non-deleted SaaS plans. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_plat_saas_plans_name_active" ON "platform_saas_plans" (LOWER(BTRIM("name"))) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops the partial unique index cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_plat_saas_plans_name_active"`);
  }
}
