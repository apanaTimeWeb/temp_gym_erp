// RESPONSIBILITY: Forward migration adding description, image_url, unit, barcode, cost_price_minor, reorder_threshold & audit cols to TENANT_DB.store_products (Rules 24A, 60, 100, 109).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> ADDITIVE / REVERSIBLE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerStoreProductsAddCatalogDetailColumns1766482920000 implements MigrationInterface {
  name = 'ManagerStoreProductsAddCatalogDetailColumns1766482920000';

  /** Adds catalog detail columns, integrity CHECK constraints, and active branch index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "store_products"
        ADD COLUMN "description" varchar(1000) NULL,
        ADD COLUMN "image_url" varchar(500) NULL,
        ADD COLUMN "unit" varchar(40) NULL,
        ADD COLUMN "barcode" varchar(64) NULL,
        ADD COLUMN "cost_price_minor" integer NULL,
        ADD COLUMN "reorder_threshold" integer NOT NULL DEFAULT 10,
        ADD COLUMN "created_by_id" uuid NULL,
        ADD COLUMN "updated_by_id" uuid NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "store_products"
        ADD CONSTRAINT "CHK_store_prod_cost_nn"
          CHECK ("cost_price_minor" IS NULL OR "cost_price_minor" >= 0),
        ADD CONSTRAINT "CHK_store_prod_reorder_nn"
          CHECK ("reorder_threshold" >= 0),
        ADD CONSTRAINT "CHK_store_prod_currency_iso3"
          CHECK (char_length("currency") = 3 AND "currency" = upper("currency"))
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_store_prod_gym_br_active"
        ON "store_products" ("gym_id", "branch_id", "is_active")
        WHERE "deleted_at" IS NULL
    `);
  }

  /** Reverts added index, constraints, and columns cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_store_prod_gym_br_active"`);
    await queryRunner.query(`
      ALTER TABLE "store_products"
        DROP CONSTRAINT IF EXISTS "CHK_store_prod_currency_iso3",
        DROP CONSTRAINT IF EXISTS "CHK_store_prod_reorder_nn",
        DROP CONSTRAINT IF EXISTS "CHK_store_prod_cost_nn",
        DROP COLUMN IF EXISTS "updated_by_id",
        DROP COLUMN IF EXISTS "created_by_id",
        DROP COLUMN IF EXISTS "reorder_threshold",
        DROP COLUMN IF EXISTS "cost_price_minor",
        DROP COLUMN IF EXISTS "barcode",
        DROP COLUMN IF EXISTS "unit",
        DROP COLUMN IF EXISTS "image_url",
        DROP COLUMN IF EXISTS "description"
    `);
  }
}
