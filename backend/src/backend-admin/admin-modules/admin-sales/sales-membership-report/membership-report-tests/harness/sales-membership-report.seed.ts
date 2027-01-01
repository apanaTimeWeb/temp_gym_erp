// RESPONSIBILITY: Repeat-safe disposable TENANT_DB fixture seed for sales-membership-report verification (Rule 113).
// FLOW: Disposable PG verification script -> seedSalesMemReportFixture(db, ids) -> ON CONFLICT DO NOTHING.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface SalesMemReportSeedIds {
  readonly gymId: string;
  readonly branchAId: string;
  readonly branchBId: string;
  readonly planGoldId: string;
  readonly planSilverId: string;
  readonly couponId: string;
  readonly member1Id: string;
  readonly member2Id: string;
}

/** Inserts idempotent timezone, branches, plans, coupon, members, initial + renewal subs, payment, and PROCESSED/PENDING refunds. */
export async function seedSalesMemReportFixture(
  db: QueryRunner | EntityManager,
  ids: SalesMemReportSeedIds,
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
       ($2::uuid, $1::uuid, 'SR-A', 'Andheri East', 'Mumbai', 120, true, true, 'INR'),
       ($3::uuid, $1::uuid, 'SR-B', 'Bandra West', 'Mumbai', 80, false, true, 'INR')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId],
  );
  await db.query(
    `INSERT INTO "membership_plans" ("id", "gym_id", "code", "name", "duration_days", "price_minor", "currency")
     VALUES
       ($2::uuid, $1::uuid, 'SR-GOLD', 'Gold Annual', 365, 200000, 'INR'),
       ($3::uuid, $1::uuid, 'SR-SILV', 'Silver Monthly', 30, 50000, 'INR')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.planGoldId, ids.planSilverId],
  );
  await db.query(
    `INSERT INTO "coupons" ("id", "gym_id", "code", "description", "discount_type", "discount_percent", "valid_from_date", "valid_until_date", "status")
     VALUES ($2::uuid, $1::uuid, 'GOLD10', 'Gold 10%', 'PERCENT'::"coupons_discount_type_enum", 10, '2026-01-01', '2027-12-31', 'ACTIVE'::"coupons_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.couponId],
  );
  await db.query(
    `INSERT INTO "members" ("id", "gym_id", "branch_id", "member_code", "full_name", "phone", "referral_source", "status")
     VALUES
       ($4::uuid, $1::uuid, $2::uuid, 'SR-M1', 'Riya', '9800001001', 'INSTAGRAM', 'ACTIVE'::"members_status_enum"),
       ($5::uuid, $1::uuid, $3::uuid, 'SR-M2', 'Veer', '9800001002', 'WALK_IN', 'ACTIVE'::"members_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId, ids.member1Id, ids.member2Id],
  );
  await db.query(
    `INSERT INTO "member_subscriptions" ("id", "gym_id", "branch_id", "member_id", "plan_id", "coupon_id", "total_minor", "paid_minor", "due_minor", "currency", "start_date", "end_date", "status", "created_at")
     VALUES
       ('91000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $6::uuid, $4::uuid, NULL, 200000, 200000, 0, 'INR', '2026-11-01', '2026-11-30', 'EXPIRED'::"member_subs_status_enum", '2026-11-01T06:00:00.000Z'),
       ('91000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, $6::uuid, $4::uuid, $8::uuid, 200000, 150000, 50000, 'INR', '2026-12-05', '2027-01-04', 'ACTIVE'::"member_subs_status_enum", '2026-12-05T06:00:00.000Z'),
       ('91000000-0000-4000-8000-000000000003'::uuid, $1::uuid, $3::uuid, $7::uuid, $5::uuid, NULL, 50000, 50000, 0, 'INR', '2026-12-10', '2027-01-09', 'ACTIVE'::"member_subs_status_enum", '2026-12-10T06:00:00.000Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId, ids.planGoldId, ids.planSilverId, ids.member1Id, ids.member2Id, ids.couponId],
  );
  await db.query(
    `INSERT INTO "payments" ("id", "gym_id", "branch_id", "member_id", "amount_minor", "currency", "method", "status", "paid_at")
     VALUES ('b9000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, 150000, 'INR', 'UPI'::"payments_method_enum", 'PAID'::"payments_status_enum", '2026-12-05T06:00:00.000Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.member1Id],
  );
  await db.query(
    `INSERT INTO "payment_refunds" ("id", "gym_id", "branch_id", "payment_id", "amount_minor", "currency", "status", "processed_at")
     VALUES
       ('c9000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, 'b9000000-0000-4000-8000-000000000001'::uuid, 20000, 'INR', 'PROCESSED'::"payment_refunds_status_enum", '2026-12-12T06:00:00.000Z'),
       ('c9000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, 'b9000000-0000-4000-8000-000000000001'::uuid, 99999, 'INR', 'PENDING'::"payment_refunds_status_enum", '2026-12-12T06:00:00.000Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId],
  );
}
