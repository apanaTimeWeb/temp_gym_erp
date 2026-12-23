// RESPONSIBILITY: Creates TENANT_DB.tenant_payment_methods storing tokenized gateway references only (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminBillingPayMethodsCreatePayMethodsTable1766478780000 implements MigrationInterface {
  name = 'AdminBillingPayMethodsCreatePayMethodsTable1766478780000';

  /** Creates tenant_payment_methods table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "tenant_payment_methods" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "provider" varchar(40) NOT NULL,
        "gateway_token_id" varchar(160) NOT NULL,
        "brand" varchar(40) NULL,
        "last4" varchar(4) NULL,
        "is_default" boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_tenant_payment_methods" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_tenant_pm_token_active" ON "tenant_payment_methods" ("gym_id", "gateway_token_id") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops tenant_payment_methods cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "tenant_payment_methods"`);
  }
}
