// RESPONSIBILITY: Creates TENANT_DB.store_products with partial unique SKU index and non-negative stock CHECK (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerStoreProductsCreateProductsTable1766480100000 implements MigrationInterface {
  name = 'ManagerStoreProductsCreateProductsTable1766480100000';

  /** Creates store_products table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "store_products" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "sku" varchar(64) NOT NULL,
        "name" varchar(140) NOT NULL,
        "price_minor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "stock_qty" integer NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_store_products" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_store_prod_price_nn" CHECK ("price_minor" >= 0),
        CONSTRAINT "CHK_store_prod_stock_nn" CHECK ("stock_qty" >= 0),
        CONSTRAINT "FK_store_prod_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_store_prod_br_sku_active" ON "store_products" ("branch_id", "sku") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops store_products cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "store_products"`);
  }
}
