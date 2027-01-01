// RESPONSIBILITY: Repeat-safe disposable TENANT_DB fixture seed for hr-performance-analytics verification (Rule 113).
// FLOW: Disposable PG verification script -> seedHrPerformanceFixture(db, ids) -> ON CONFLICT DO NOTHING.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface HrPerfSeedIds {
  readonly gymId: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly staffActiveId: string;
  readonly staffLowId: string;
  readonly ptPackageId: string;
}

/** Inserts idempotent branch, timezone, active/low/terminated staff, coaching sessions, PT assignment, and staff attendance. */
export async function seedHrPerformanceFixture(
  db: QueryRunner | EntityManager,
  ids: HrPerfSeedIds,
): Promise<void> {
  await db.query(
    `INSERT INTO "tenant_settings" ("gym_id", "setting_key", "business_timezone")
     VALUES ($1::uuid, 'general', 'Asia/Kolkata')
     ON CONFLICT DO NOTHING`,
    [ids.gymId],
  );
  await db.query(
    `INSERT INTO "branches" ("id", "gym_id", "code", "name", "city")
     VALUES ($2::uuid, $1::uuid, 'HRP-B1', 'Main Studio', 'Mumbai')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId],
  );
  await db.query(
    `INSERT INTO "members" ("id", "gym_id", "branch_id", "member_code", "full_name", "phone", "status")
     VALUES ($3::uuid, $1::uuid, $2::uuid, 'HRP-M1', 'Client One', '9800000301', 'ACTIVE'::"members_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId, ids.memberId],
  );
  await db.query(
    `INSERT INTO "staff" ("id", "gym_id", "primary_branch_id", "employee_code", "full_name", "email", "phone", "role_code", "salary_minor", "status")
     VALUES
       ($3::uuid, $1::uuid, $2::uuid, 'HRP-S1', 'Coach Star', 'star@test.local', '9800000311', 'TRAINER', 30000, 'ACTIVE'::"staff_status_enum"),
       ($4::uuid, $1::uuid, $2::uuid, 'HRP-S2', 'Coach Junior', 'junior@test.local', '9800000312', 'TRAINER', 20000, 'ACTIVE'::"staff_status_enum"),
       ('44444444-4444-4444-8444-444444444499'::uuid, $1::uuid, $2::uuid, 'HRP-SX', 'Terminated Staff', 'term@test.local', '9800000319', 'TRAINER', 15000, 'TERMINATED'::"staff_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId, ids.staffActiveId, ids.staffLowId],
  );
  await db.query(
    `INSERT INTO "pt_packages" ("id", "gym_id", "branch_id", "name", "session_count", "price_minor", "currency", "validity_days")
     VALUES ($3::uuid, $1::uuid, $2::uuid, 'PT 10 Pack', 10, 50000, 'INR', 60)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId, ids.ptPackageId],
  );
  await db.query(
    `INSERT INTO "pt_assignments" ("id", "gym_id", "branch_id", "member_id", "trainer_staff_id", "package_id", "remaining_sessions", "price_minor", "currency", "status")
     VALUES ('74000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, 8, 50000, 'INR', 'ACTIVE'::"pt_assignments_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId, ids.memberId, ids.staffActiveId, ids.ptPackageId],
  );
  await db.query(
    `INSERT INTO "coaching_sessions" ("id", "gym_id", "branch_id", "member_id", "trainer_staff_id", "scheduled_at", "duration_minutes", "status")
     VALUES
       ('84000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, $4::uuid, NOW(), 60, 'COMPLETED'::"coach_sess_status_enum"),
       ('84000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, $3::uuid, $4::uuid, NOW(), 60, 'COMPLETED'::"coach_sess_status_enum"),
       ('84000000-0000-4000-8000-000000000003'::uuid, $1::uuid, $2::uuid, $3::uuid, $4::uuid, NOW(), 60, 'CANCELLED'::"coach_sess_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId, ids.memberId, ids.staffActiveId],
  );
  await db.query(
    `INSERT INTO "attendance_records" ("id", "gym_id", "branch_id", "subject_type", "subject_id", "attendance_date", "status")
     VALUES
       ('94000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, 'STAFF'::"attend_subject_type_enum", $3::uuid, (NOW() AT TIME ZONE 'Asia/Kolkata')::date, 'PRESENT'::"attend_status_enum"),
       ('94000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, 'STAFF'::"attend_subject_type_enum", $4::uuid, (NOW() AT TIME ZONE 'Asia/Kolkata')::date, 'ABSENT'::"attend_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId, ids.staffActiveId, ids.staffLowId],
  );
}
