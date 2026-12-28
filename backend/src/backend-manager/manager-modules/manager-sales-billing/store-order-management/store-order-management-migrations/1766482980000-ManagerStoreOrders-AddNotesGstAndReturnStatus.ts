// RESPONSIBILITY: Forward migration adding notes, gst_amount_minor, return_status enum, checks & query indexes to TENANT_DB.store_orders / store_order_items (Rules 24A, 60, 95, 100, 109).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> ADDITIVE / REVERSIBLE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerStoreOrdersAddNotesGstAndReturnStatus1766482980000 implements MigrationInterface {
  name = 'ManagerStoreOrdersAddNotesGstAndReturnStatus1766482980000';

  /** Adds return_status enum, notes, gst_amount_minor, checks, and scoped indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "store_orders_return_status_enum" AS ENUM ('NONE', 'PARTIAL', 'FULL')
    `);
    await queryRunner.query(`
      ALTER TABLE "store_orders"
        ADD COLUMN "gst_amount_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN "notes" varchar(500) NULL,
        ADD COLUMN "return_status" "store_orders_return_status_enum" NOT NULL DEFAULT 'NONE'
    `);
    await queryRunner.query(`
      ALTER TABLE "store_orders"
        ADD CONSTRAINT "CHK_store_ord_gst_nn" CHECK ("gst_amount_minor" >= 0),
        ADD CONSTRAINT "CHK_store_ord_currency_iso3"
          CHECK (char_length("currency") = 3 AND "currency" = upper("currency"))
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_store_ord_gym_br_created"
        ON "store_orders" ("gym_id", "branch_id", "created_at" DESC)
        WHERE "deleted_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_store_ord_it_ord_id"
        ON "store_order_items" ("gym_id", "branch_id", "order_id")
        WHERE "deleted_at" IS NULL
    `);
  }

  /** Reverts added indexes, constraints, columns, and enum type cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_store_ord_it_ord_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_store_ord_gym_br_created"`);
    await queryRunner.query(`
      ALTER TABLE "store_orders"
        DROP CONSTRAINT IF EXISTS "CHK_store_ord_currency_iso3",
        DROP CONSTRAINT IF EXISTS "CHK_store_ord_gst_nn",
        DROP COLUMN IF EXISTS "return_status",
        DROP COLUMN IF EXISTS "notes",
        DROP COLUMN IF EXISTS "gst_amount_minor"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "store_orders_return_status_enum"`);
  }
}
