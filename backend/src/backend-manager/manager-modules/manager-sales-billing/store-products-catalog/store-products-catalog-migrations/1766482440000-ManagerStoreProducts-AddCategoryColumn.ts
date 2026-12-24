// RESPONSIBILITY: Additive migration adding category column + index to TENANT_DB.store_products (FCR-169).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerStoreProductsAddCategoryColumn1766482440000 implements MigrationInterface {
  name = 'ManagerStoreProductsAddCategoryColumn1766482440000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "store_products"
        ADD COLUMN IF NOT EXISTS "category" varchar(64) NOT NULL DEFAULT 'GENERAL'
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_store_products_gym_cat" ON "store_products" ("gym_id", "category") WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_store_products_gym_cat"`);
    await queryRunner.query(`ALTER TABLE "store_products" DROP COLUMN IF EXISTS "category"`);
  }
}
