// RESPONSIBILITY: Repeat-safe disposable TENANT_DB fixture seed for sales-store-sales verification (Rule 113).
// FLOW: Disposable PG verification script -> seedSalesStoreFixture(db, ids) -> ON CONFLICT DO NOTHING.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface SalesStoreSeedIds {
  readonly gymId: string;
  readonly branchAId: string;
  readonly branchBId: string;
  readonly memberId: string;
  readonly prodLowId: string;
  readonly prodHealthyId: string;
  readonly orderPaidId: string;
  readonly orderCancelledId: string;
}

/** Inserts idempotent branches, active low/healthy products, PAID order with items, and CANCELLED order (excluded from revenue). */
export async function seedSalesStoreFixture(
  db: QueryRunner | EntityManager,
  ids: SalesStoreSeedIds,
): Promise<void> {
  await db.query(
    `INSERT INTO "tenant_settings" ("gym_id", "setting_key", "business_timezone")
     VALUES ($1::uuid, 'general', 'Asia/Kolkata')
     ON CONFLICT DO NOTHING`,
    [ids.gymId],
  );
  await db.query(
    `INSERT INTO "branches" ("id", "gym_id", "code", "name", "city", "max_capacity", "is_primary", "is_active", "currency")
     VALUES
       ($2::uuid, $1::uuid, 'SS-A', 'Andheri East', 'Mumbai', 120, true, true, 'INR'),
       ($3::uuid, $1::uuid, 'SS-B', 'Bandra West', 'Mumbai', 80, false, true, 'INR')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId],
  );
  await db.query(
    `INSERT INTO "members" ("id", "gym_id", "branch_id", "member_code", "full_name", "phone", "status")
     VALUES ($3::uuid, $1::uuid, $2::uuid, 'SS-M1', 'Riya', '9876543210', 'ACTIVE'::"members_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.memberId],
  );
  await db.query(
    `INSERT INTO "store_products" ("id", "gym_id", "branch_id", "sku", "name", "price_minor", "currency", "stock_qty", "is_active")
     VALUES
       ($3::uuid, $1::uuid, $2::uuid, 'SKU-WHEY-1KG', 'Whey Protein 1kg', 249900, 'INR', 8, true),
       ($4::uuid, $1::uuid, $2::uuid, 'SKU-SHAKER', 'Protein Shaker', 49900, 'INR', 25, true)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.prodLowId, ids.prodHealthyId],
  );
  await db.query(
    `INSERT INTO "store_orders" ("id", "gym_id", "branch_id", "member_id", "order_number", "total_minor", "currency", "status", "created_at")
     VALUES
       ($4::uuid, $1::uuid, $2::uuid, $3::uuid, 'ORD-1001', 299800, 'INR', 'PAID'::"store_orders_status_enum", '2026-12-10T10:30:00.000Z'),
       ($5::uuid, $1::uuid, $2::uuid, NULL, 'ORD-1002', 99900, 'INR', 'CANCELLED'::"store_orders_status_enum", '2026-12-11T10:30:00.000Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.memberId, ids.orderPaidId, ids.orderCancelledId],
  );
  await db.query(
    `INSERT INTO "store_order_items" ("id", "gym_id", "branch_id", "order_id", "product_id", "quantity", "unit_price_minor", "line_total_minor")
     VALUES
       ('95000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, $4::uuid, 1, 249900, 249900),
       ('95000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, $3::uuid, $5::uuid, 1, 49900, 49900)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.orderPaidId, ids.prodLowId, ids.prodHealthyId],
  );
}
