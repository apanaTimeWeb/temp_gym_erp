// RESPONSIBILITY: Repeat-safe disposable TENANT_DB fixture seed for gyms-comparison verification (Rule 113).
// FLOW: Disposable PG verification script -> seedGymsComparisonFixture(db, ids) -> ON CONFLICT DO NOTHING.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface GymsComparisonSeedIds {
  readonly gymId: string;
  readonly branchAId: string;
  readonly branchBId: string;
  readonly memberAId: string;
  readonly memberBId: string;
  readonly staffAId: string;
}

/** Inserts two branches with payments, refund, APPROVED/DRAFT expenses, payroll, active/blacklisted members, staff, and live occupancy. */
export async function seedGymsComparisonFixture(
  db: QueryRunner | EntityManager,
  ids: GymsComparisonSeedIds,
): Promise<void> {
  const month = '2026-12';
  await db.query(
    `INSERT INTO "tenant_settings" ("gym_id", "setting_key", "business_timezone")
     VALUES ($1::uuid, 'general', 'Asia/Kolkata')
     ON CONFLICT DO NOTHING`,
    [ids.gymId],
  );
  await db.query(
    `INSERT INTO "branches" ("id", "gym_id", "code", "name", "address", "city", "state", "opening_time", "closing_time", "max_capacity", "timezone", "currency", "is_active")
     VALUES
       ($2::uuid, $1::uuid, 'CMP-A', 'Alpha Main', 'MG Road', 'Mumbai', 'MH', '06:00', '22:00', 120, 'Asia/Kolkata', 'INR', true),
       ($3::uuid, $1::uuid, 'CMP-B', 'Beta Studio', 'Link Road', 'Pune', 'MH', '07:00', '21:00', 80, 'Asia/Kolkata', 'INR', false)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.branchBId],
  );
  await db.query(
    `INSERT INTO "members" ("id", "gym_id", "branch_id", "member_code", "full_name", "phone", "status")
     VALUES
       ($3::uuid, $1::uuid, $2::uuid, 'CMP-M1', 'Aarav', '9800000101', 'ACTIVE'::"members_status_enum"),
       ($4::uuid, $1::uuid, $2::uuid, 'CMP-M2', 'Blocked', '9800000102', 'BLACKLISTED'::"members_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.memberAId, ids.memberBId],
  );
  await db.query(
    `INSERT INTO "staff" ("id", "gym_id", "primary_branch_id", "employee_code", "full_name", "email", "phone", "role_code", "salary_minor", "status")
     VALUES ($3::uuid, $1::uuid, $2::uuid, 'CMP-S1', 'Coach A', 'cmp.coach@test.local', '9800000201', 'TRAINER', 25000, 'ACTIVE'::"staff_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.staffAId],
  );
  await db.query(
    `INSERT INTO "branch_staff" ("id", "gym_id", "branch_id", "staff_id")
     VALUES ('f2000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.staffAId],
  );
  await db.query(
    `INSERT INTO "payments" ("id", "gym_id", "branch_id", "member_id", "amount_minor", "currency", "method", "status", "paid_at")
     VALUES
       ('b2000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, 150000, 'INR', 'UPI'::"payments_method_enum", 'PAID'::"payments_status_enum", '2026-12-10T06:00:00Z'),
       ('b2000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, $3::uuid, 50000, 'INR', 'CARD'::"payments_method_enum", 'FAILED'::"payments_status_enum", '2026-12-11T06:00:00Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.memberAId],
  );
  await db.query(
    `INSERT INTO "payment_refunds" ("id", "gym_id", "branch_id", "payment_id", "amount_minor", "currency", "status", "processed_at")
     VALUES ('c2000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, 'b2000000-0000-4000-8000-000000000001'::uuid, 20000, 'INR', 'PROCESSED'::"payment_refunds_status_enum", '2026-12-12T06:00:00Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId],
  );
  await db.query(
    `INSERT INTO "expenses" ("id", "gym_id", "branch_id", "category", "title", "amount_minor", "currency", "status", "expense_date")
     VALUES
       ('d2000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, 'RENT', 'Lease', 40000, 'INR', 'APPROVED'::"expenses_status_enum", '2026-12-05'),
       ('d2000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, 'MISC', 'Draft', 99000, 'INR', 'DRAFT'::"expenses_status_enum", '2026-12-06')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId],
  );
  await db.query(
    `INSERT INTO "payrolls" ("id", "gym_id", "branch_id", "staff_id", "period_month", "total_minor", "paid_minor", "pending_minor", "currency", "status")
     VALUES ('e2000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, $4, 25000, 25000, 0, 'INR', 'PAID'::"payrolls_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.staffAId, month],
  );
  await db.query(
    `INSERT INTO "attendance_records" ("id", "gym_id", "branch_id", "subject_type", "subject_id", "attendance_date", "status", "check_out_at")
     VALUES ('a2000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, 'MEMBER'::"attend_subject_type_enum", $3::uuid, (NOW() AT TIME ZONE 'Asia/Kolkata')::date, 'PRESENT'::"attend_status_enum", NULL)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchAId, ids.memberAId],
  );
}
