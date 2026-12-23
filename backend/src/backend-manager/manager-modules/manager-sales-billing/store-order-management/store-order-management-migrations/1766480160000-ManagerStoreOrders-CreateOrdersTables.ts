// RESPONSIBILITY: Creates TENANT_DB.store_orders and store_order_items (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerStoreOrdersCreateOrdersTables1766480160000 implements MigrationInterface {
  name = 'ManagerStoreOrdersCreateOrdersTables1766480160000';

  /** Creates store_orders and store_order_items with FKs and bounds checks. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "store_orders_status_enum" AS ENUM ('PENDING', 'PAID', 'CANCELLED', 'REFUNDED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "store_orders" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "member_id" uuid NULL,
        "order_number" varchar(48) NOT NULL,
        "total_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "status" "store_orders_status_enum" NOT NULL DEFAULT 'PENDING',
        CONSTRAINT "PK_store_orders" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_store_ord_total_nn" CHECK ("total_minor" >= 0),
        CONSTRAINT "FK_store_ord_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_store_ord_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_store_ord_num_active" ON "store_orders" ("gym_id", "order_number") WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "store_order_items" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "order_id" uuid NOT NULL,
        "product_id" uuid NOT NULL,
        "quantity" integer NOT NULL,
        "unit_price_minor" integer NOT NULL,
        "line_total_minor" integer NOT NULL,
        CONSTRAINT "PK_store_order_items" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_store_ord_items_qty_pos" CHECK ("quantity" > 0),
        CONSTRAINT "CHK_store_ord_items_amt_nn" CHECK ("unit_price_minor" >= 0 AND "line_total_minor" >= 0),
        CONSTRAINT "FK_store_ord_it_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_store_ord_items_ord_ord_id" FOREIGN KEY ("order_id") REFERENCES "store_orders"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_store_ord_items_prod_prod_id" FOREIGN KEY ("product_id") REFERENCES "store_products"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops store_order_items, store_orders, and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "store_order_items"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "store_orders"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "store_orders_status_enum"`);
  }
}
