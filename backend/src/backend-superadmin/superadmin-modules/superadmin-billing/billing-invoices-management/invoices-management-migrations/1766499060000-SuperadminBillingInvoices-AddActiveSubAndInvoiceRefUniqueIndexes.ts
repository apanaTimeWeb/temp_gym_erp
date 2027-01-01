// RESPONSIBILITY: Forward additive migration adding partial unique indexes for active gym subscriptions (BUG-0284) and normalized invoice payment references (BUG-0285).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive upgrade (reversible via DROP INDEX IF EXISTS).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBillingInvoicesAddActiveSubAndInvoiceRefUniqueIndexes1766499060000 implements MigrationInterface {
  name = 'SuperadminBillingInvoicesAddActiveSubAndInvoiceRefUniqueIndexes1766499060000';

  /** Enforces at most one live TRIAL/ACTIVE/PAST_DUE subscription per gym and unique non-empty normalized invoice payment references. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_plat_saas_subs_active_gym"
      ON "platform_saas_subscriptions" ("gym_id")
      WHERE "deleted_at" IS NULL AND "status" IN ('TRIAL', 'ACTIVE', 'PAST_DUE')
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_plat_saas_inv_ref_norm"
      ON "platform_saas_invoices" (LOWER(TRIM("reference_number")))
      WHERE "deleted_at" IS NULL AND "reference_number" IS NOT NULL AND TRIM("reference_number") <> ''
    `);
  }

  /** Drops both partial unique indexes cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_plat_saas_inv_ref_norm"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_plat_saas_subs_active_gym"`);
  }
}
