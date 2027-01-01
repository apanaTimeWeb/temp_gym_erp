// RESPONSIBILITY: Repeat-safe disposable TENANT_DB fixture seed for sales-pending-payments verification (Rule 113).
// FLOW: Disposable PG verification script -> seedSalesPendingFixture(db, ids) -> ON CONFLICT DO NOTHING.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface SalesPendingSeedIds {
  readonly gymId: string;
  readonly branchAId: string;
  readonly branchBId: string;
  readonly planGoldId: string;
  readonly member1Id: string;
  readonly member2Id: string;
  readonly member3Id: string;
}

/** Inserts idempotent overdue due, current pending due, fully-paid sub (excluded), and cancelled due (excluded). */
export async function seedSalesPendingFixture(
  db: QueryRunner | EntityManager,
  ids: SalesPendingSeedIds,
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
       ($2::uuid, $1::uuid, 'SP-A', 'Andheri East', 'Mumbai', 120, true, true, 'INR'),
       ($3::uuid, $1::uuid, 'SP-B', 'Bandra West', 'Mumbai', 80, false, true, 'INR')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId],
  );
  await db.query(
    `INSERT INTO "membership_plans" ("id", "gym_id", "code", "name", "tier", "duration_days", "price_minor", "currency")
     VALUES ($2::uuid, $1::uuid, 'SP-GOLD', 'Annual Pro', 'GOLD'::"mem_plans_tier_enum", 365, 180000, 'INR')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.planGoldId],
  );
  await db.query(
    `INSERT INTO "members" ("id", "gym_id", "branch_id", "member_code", "full_name", "email", "phone", "gender", "status")
     VALUES
       ($4::uuid, $1::uuid, $2::uuid, 'SP-M1', 'Ravi Verma', 'ravi@test.local', '9876543210', 'Male', 'ACTIVE'::"members_status_enum"),
       ($5::uuid, $1::uuid, $3::uuid, 'SP-M2', 'Sana Khan', 'sana@test.local', '9876543211', 'Female', 'ACTIVE'::"members_status_enum"),
       ($6::uuid, $1::uuid, $2::uuid, 'SP-M3', 'Paid User', 'paid@test.local', '9876543212', 'Male', 'ACTIVE'::"members_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId, ids.member1Id, ids.member2Id, ids.member3Id],
  );
  await db.query(
    `INSERT INTO "member_subscriptions" ("id", "gym_id", "branch_id", "member_id", "plan_id", "total_minor", "paid_minor", "due_minor", "currency", "start_date", "end_date", "status", "created_at")
     VALUES
       ('93000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $5::uuid, $4::uuid, 180000, 0, 180000, 'INR', '2026-11-10', '2026-12-10', 'ACTIVE'::"member_subs_status_enum", '2026-12-02T06:00:00.000Z'),
       ('93000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $3::uuid, $6::uuid, $4::uuid, 50000, 20000, 30000, 'INR', '2026-12-01', '2027-01-15', 'ACTIVE'::"member_subs_status_enum", '2026-12-05T06:00:00.000Z'),
       ('93000000-0000-4000-8000-000000000003'::uuid, $1::uuid, $2::uuid, $7::uuid, $4::uuid, 50000, 50000, 0, 'INR', '2026-12-01', '2027-01-15', 'ACTIVE'::"member_subs_status_enum", '2026-12-06T06:00:00.000Z'),
       ('93000000-0000-4000-8000-000000000004'::uuid, $1::uuid, $2::uuid, $7::uuid, $4::uuid, 50000, 0, 50000, 'INR', '2026-12-01', '2027-01-15', 'CANCELLED'::"member_subs_status_enum", '2026-12-07T06:00:00.000Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId, ids.planGoldId, ids.member1Id, ids.member2Id, ids.member3Id],
  );
}
