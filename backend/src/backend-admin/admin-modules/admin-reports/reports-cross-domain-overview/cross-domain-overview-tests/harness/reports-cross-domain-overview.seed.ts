// RESPONSIBILITY: Repeat-safe disposable TENANT_DB fixture seed for reports-cross-domain-overview verification (Rule 113).
// FLOW: Disposable PG verification script -> seedCrossDomainFixture(db, ids) -> ON CONFLICT DO NOTHING.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface CrossDomainSeedIds {
  readonly gymId: string;
  readonly branchAId: string;
  readonly branchBId: string;
  readonly memberId: string;
  readonly staffId: string;
  readonly planId: string;
}

/** Inserts idempotent branches, timezone, member, sub, staff, payroll, payments, refund, APPROVED/DRAFT expenses, and check-ins. */
export async function seedCrossDomainFixture(
  db: QueryRunner | EntityManager,
  ids: CrossDomainSeedIds,
): Promise<void> {
  const month = new Date().toISOString().slice(0, 7);
  await db.query(
    `INSERT INTO "tenant_settings" ("gym_id", "setting_key", "business_timezone") VALUES ($1::uuid, 'general', 'Asia/Kolkata') ON CONFLICT DO NOTHING`,
    [ids.gymId],
  );
  await db.query(
    `INSERT INTO "branches" ("id", "gym_id", "code", "name", "city", "max_capacity", "is_primary", "is_active", "currency")
     VALUES
       ($2::uuid, $1::uuid, 'CD-A', 'Main Hub', 'Mumbai', 100, true, true, 'INR'),
       ($3::uuid, $1::uuid, 'CD-B', 'West Hub', 'Pune', 50, false, false, 'INR')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId],
  );
  await db.query(
    `INSERT INTO "membership_plans" ("id", "gym_id", "code", "name", "duration_days", "price_minor", "currency")
     VALUES ($2::uuid, $1::uuid, 'CD-GOLD', 'Gold', 30, 10000, 'INR') ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.planId],
  );
  await db.query(
    `INSERT INTO "members" ("id", "gym_id", "branch_id", "member_code", "full_name", "phone", "status")
     VALUES ($3::uuid, $1::uuid, $2::uuid, 'CD-M1', 'Riya', '9800000501', 'ACTIVE'::"members_status_enum") ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.memberId],
  );
  await db.query(
    `INSERT INTO "member_subscriptions" ("id", "gym_id", "branch_id", "member_id", "plan_id", "total_minor", "paid_minor", "due_minor", "start_date", "end_date", "status")
     VALUES ('76000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, $4::uuid, 10000, 10000, 0, CURRENT_DATE, (CURRENT_DATE + 30), 'ACTIVE'::"member_subs_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.memberId, ids.planId],
  );
  await db.query(
    `INSERT INTO "staff" ("id", "gym_id", "primary_branch_id", "employee_code", "full_name", "email", "phone", "role_code", "salary_minor", "status")
     VALUES ($3::uuid, $1::uuid, $2::uuid, 'CD-S1', 'Staff CD', 'cd@test.local', '9800000511', 'TRAINER', 20000, 'ACTIVE'::"staff_status_enum") ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.staffId],
  );
  await db.query(
    `INSERT INTO "payrolls" ("id", "gym_id", "branch_id", "staff_id", "period_month", "total_minor", "paid_minor", "pending_minor", "currency", "status")
     VALUES ('e6000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, $4, 20000, 20000, 0, 'INR', 'PAID'::"payrolls_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.staffId, month],
  );
  await db.query(
    `INSERT INTO "payments" ("id", "gym_id", "branch_id", "member_id", "amount_minor", "currency", "method", "status", "paid_at")
     VALUES ('b6000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, 120000, 'INR', 'UPI'::"payments_method_enum", 'PAID'::"payments_status_enum", NOW())
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.memberId],
  );
  await db.query(
    `INSERT INTO "payment_refunds" ("id", "gym_id", "branch_id", "payment_id", "amount_minor", "currency", "status", "processed_at")
     VALUES ('c6000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, 'b6000000-0000-4000-8000-000000000001'::uuid, 20000, 'INR', 'PROCESSED'::"payment_refunds_status_enum", NOW())
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId],
  );
  await db.query(
    `INSERT INTO "expenses" ("id", "gym_id", "branch_id", "category", "title", "amount_minor", "currency", "status", "expense_date")
     VALUES
       ('d6000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, 'RENT', 'Lease', 30000, 'INR', 'APPROVED'::"expenses_status_enum", CURRENT_DATE),
       ('d6000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, 'MISC', 'Draft', 77777, 'INR', 'DRAFT'::"expenses_status_enum", CURRENT_DATE)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId],
  );
  await db.query(
    `INSERT INTO "attendance_records" ("id", "gym_id", "branch_id", "subject_type", "subject_id", "attendance_date", "status", "check_in_at", "check_out_at")
     VALUES
       ('a6000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, 'MEMBER'::"attend_subject_type_enum", $3::uuid, (NOW() AT TIME ZONE 'Asia/Kolkata')::date, 'PRESENT'::"attend_status_enum", (date_trunc('day', NOW() AT TIME ZONE 'Asia/Kolkata') + interval '18 hours') AT TIME ZONE 'Asia/Kolkata', NULL),
       ('a6000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, 'MEMBER'::"attend_subject_type_enum", $3::uuid, ((NOW() AT TIME ZONE 'Asia/Kolkata')::date - 1), 'ABSENT'::"attend_status_enum", NULL, NULL)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.memberId],
  );
}
