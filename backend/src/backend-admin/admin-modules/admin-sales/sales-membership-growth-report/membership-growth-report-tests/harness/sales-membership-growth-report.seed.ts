// RESPONSIBILITY: Repeat-safe disposable TENANT_DB fixture seed for sales-membership-growth-report verification (Rule 113).
// FLOW: Disposable PG verification script -> seedMemGrowthFixture(db, ids) -> ON CONFLICT DO NOTHING.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface MemGrowthSeedIds {
  readonly gymId: string;
  readonly branchAId: string;
  readonly branchBId: string;
  readonly planId: string;
  readonly member1Id: string;
  readonly member2Id: string;
  readonly member3Id: string;
}

/** Inserts idempotent timezone, 2 branches, plan, 3 members, initial + renewal subs, and a CANCELLED exit sub. */
export async function seedMemGrowthFixture(
  db: QueryRunner | EntityManager,
  ids: MemGrowthSeedIds,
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
       ($2::uuid, $1::uuid, 'MG-A', 'Andheri East', 'Mumbai', 120, true, true, 'INR'),
       ($3::uuid, $1::uuid, 'MG-B', 'Bandra West', 'Mumbai', 80, false, true, 'INR')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId],
  );
  await db.query(
    `INSERT INTO "membership_plans" ("id", "gym_id", "code", "name", "duration_days", "price_minor", "currency")
     VALUES ($2::uuid, $1::uuid, 'MG-PRO', 'Pro Monthly', 30, 150000, 'INR')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.planId],
  );
  await db.query(
    `INSERT INTO "members" ("id", "gym_id", "branch_id", "member_code", "full_name", "phone", "status", "created_at")
     VALUES
       ($4::uuid, $1::uuid, $2::uuid, 'MG-M1', 'Aarav', '9800000901', 'ACTIVE'::"members_status_enum", '2026-12-05T06:00:00.000Z'),
       ($5::uuid, $1::uuid, $2::uuid, 'MG-M2', 'Diya', '9800000902', 'INACTIVE'::"members_status_enum", '2026-10-10T06:00:00.000Z'),
       ($6::uuid, $1::uuid, $3::uuid, 'MG-M3', 'Kabir', '9800000903', 'ACTIVE'::"members_status_enum", '2026-12-08T06:00:00.000Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId, ids.member1Id, ids.member2Id, ids.member3Id],
  );
  await db.query(
    `INSERT INTO "member_subscriptions" ("id", "gym_id", "branch_id", "member_id", "plan_id", "total_minor", "paid_minor", "due_minor", "start_date", "end_date", "status", "created_at", "updated_at")
     VALUES
       ('81000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $4::uuid, $6::uuid, 150000, 150000, 0, '2026-11-01', '2026-11-30', 'EXPIRED'::"member_subs_status_enum", '2026-11-01T06:00:00.000Z', '2026-11-30T06:00:00.000Z'),
       ('81000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, $4::uuid, $6::uuid, 150000, 150000, 0, '2026-12-01', '2026-12-31', 'ACTIVE'::"member_subs_status_enum", '2026-12-01T06:00:00.000Z', '2026-12-01T06:00:00.000Z'),
       ('81000000-0000-4000-8000-000000000003'::uuid, $1::uuid, $2::uuid, $5::uuid, $6::uuid, 150000, 150000, 0, '2026-10-15', '2026-11-14', 'CANCELLED'::"member_subs_status_enum", '2026-10-15T06:00:00.000Z', '2026-12-10T08:00:00.000Z'),
       ('81000000-0000-4000-8000-000000000004'::uuid, $1::uuid, $3::uuid, $7::uuid, $6::uuid, 150000, 150000, 0, '2026-12-08', '2027-01-07', 'ACTIVE'::"member_subs_status_enum", '2026-12-08T06:00:00.000Z', '2026-12-08T06:00:00.000Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId, ids.member1Id, ids.member2Id, ids.planId, ids.member3Id],
  );
}
