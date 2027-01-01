// RESPONSIBILITY: Repeat-safe disposable TENANT_DB fixture seed for sales-memberships verification (Rule 113).
// FLOW: Disposable PG verification script -> seedSalesMembershipsFixture(db, ids) -> ON CONFLICT DO NOTHING.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface SalesMembershipsSeedIds {
  readonly gymId: string;
  readonly branchAId: string;
  readonly branchBId: string;
  readonly planGoldId: string;
  readonly member1Id: string;
  readonly member2Id: string;
  readonly member3Id: string;
}

/** Inserts idempotent timezone, branches, plan, 3 members, and active (>30d), expiring_soon (<=30d), and expired subs. */
export async function seedSalesMembershipsFixture(
  db: QueryRunner | EntityManager,
  ids: SalesMembershipsSeedIds,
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
       ($2::uuid, $1::uuid, 'SM-A', 'Andheri East', 'Mumbai', 120, true, true, 'INR'),
       ($3::uuid, $1::uuid, 'SM-B', 'Bandra West', 'Mumbai', 80, false, true, 'INR')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId],
  );
  await db.query(
    `INSERT INTO "membership_plans" ("id", "gym_id", "code", "name", "tier", "duration_days", "price_minor", "currency")
     VALUES ($2::uuid, $1::uuid, 'SM-GOLD', 'Annual Pro', 'GOLD'::"mem_plans_tier_enum", 365, 120000, 'INR')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.planGoldId],
  );
  await db.query(
    `INSERT INTO "members" ("id", "gym_id", "branch_id", "member_code", "full_name", "email", "phone", "gender", "status")
     VALUES
       ($4::uuid, $1::uuid, $2::uuid, 'SM-M1', 'Aarav Sharma', 'aarav@test.local', '9876543210', 'Male', 'ACTIVE'::"members_status_enum"),
       ($5::uuid, $1::uuid, $2::uuid, 'SM-M2', 'Diya Nair', 'diya@test.local', '9876543211', 'Female', 'ACTIVE'::"members_status_enum"),
       ($6::uuid, $1::uuid, $3::uuid, 'SM-M3', 'Kabir Verma', 'kabir@test.local', '9876543212', 'Male', 'EXPIRED'::"members_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId, ids.member1Id, ids.member2Id, ids.member3Id],
  );
  await db.query(
    `INSERT INTO "member_subscriptions" ("id", "gym_id", "branch_id", "member_id", "plan_id", "total_minor", "paid_minor", "due_minor", "currency", "start_date", "end_date", "status", "created_at")
     VALUES
       ('92000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $5::uuid, $4::uuid, 120000, 120000, 0, 'INR', '2026-12-01', '2027-11-30', 'ACTIVE'::"member_subs_status_enum", '2026-12-02T06:00:00.000Z'),
       ('92000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, $6::uuid, $4::uuid, 40000, 20000, 20000, 'INR', '2026-12-01', '2027-01-10', 'ACTIVE'::"member_subs_status_enum", '2026-12-05T06:00:00.000Z'),
       ('92000000-0000-4000-8000-000000000003'::uuid, $1::uuid, $3::uuid, $7::uuid, $4::uuid, 40000, 40000, 0, 'INR', '2026-11-01', '2026-12-10', 'ACTIVE'::"member_subs_status_enum", '2026-12-06T06:00:00.000Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId, ids.planGoldId, ids.member1Id, ids.member2Id, ids.member3Id],
  );
}
