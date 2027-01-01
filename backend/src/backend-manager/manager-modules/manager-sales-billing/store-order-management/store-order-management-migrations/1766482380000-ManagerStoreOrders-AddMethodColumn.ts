// RESPONSIBILITY: Additive migration adding nullable method column + CHECK constraint to TENANT_DB.store_orders (FCR-169).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerStoreOrdersAddMethodColumn1766482380000 implements MigrationInterface {
  name = 'ManagerStoreOrdersAddMethodColumn1766482380000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "store_orders"
        ADD COLUMN IF NOT EXISTS "method" varchar(32) NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "store_orders"
        ADD CONSTRAINT "CHK_store_orders_method_valid" CHECK (
          "method" IS NULL OR "method" IN ('CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE_GATEWAY')
        )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "store_orders" DROP CONSTRAINT IF EXISTS "CHK_store_orders_method_valid"`);
    await queryRunner.query(`ALTER TABLE "store_orders" DROP COLUMN IF EXISTS "method"`);
  }
}
