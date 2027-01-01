// RESPONSIBILITY: Repeat-safe disposable MASTER_DB + TENANT_DB fixture seed for profile-overview verification (Rule 113).
// FLOW: Disposable PG verification script -> seedProfileOverviewMasterFixture / seedProfileOverviewTenantFixture.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface ProfileMasterSeedIds {
  readonly userId: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly currentSessionId: string;
  readonly otherSessionId: string;
  readonly passwordHash: string;
}

/** Inserts idempotent ADMIN user, membership, and two active device sessions in MASTER_DB. */
export async function seedProfileOverviewMasterFixture(
  db: QueryRunner | EntityManager,
  ids: ProfileMasterSeedIds,
): Promise<void> {
  await db.query(
    `INSERT INTO "platform_gyms" ("id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email", "phone")
     VALUES ($1::uuid, 'GYM-PROF', 'gym-prof', 'Profile Test Gym', 'gym_prof_test', 'Aarav Mehta', 'admin.profile@test.local', '+91 9876543210')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId],
  );
  await db.query(
    `INSERT INTO "users" ("id", "email", "password_hash", "full_name", "phone", "is_active")
     VALUES ($1::uuid, 'admin.profile@test.local', $2, 'Aarav Mehta', '+91 9876543210', true)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.userId, ids.passwordHash],
  );
  await db.query(
    `INSERT INTO "auth_user_tenant_memberships" ("id", "user_id", "gym_id", "branch_id", "role", "perm_version", "is_primary", "is_active")
     VALUES ('75000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, 'ADMIN'::"auth_user_role_enum", 1, true, true)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.userId, ids.gymId, ids.branchId],
  );
  await db.query(
    `INSERT INTO "auth_device_sessions" ("id", "user_id", "device_label", "platform")
     VALUES
       ($2::uuid, $1::uuid, 'Current Browser', 'WEB'),
       ($3::uuid, $1::uuid, 'Old Laptop', 'WEB')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.userId, ids.currentSessionId, ids.otherSessionId],
  );
}

/** Inserts idempotent branch row in TENANT_DB. */
export async function seedProfileOverviewTenantFixture(
  db: QueryRunner | EntityManager,
  ids: { readonly gymId: string; readonly branchId: string },
): Promise<void> {
  await db.query(
    `INSERT INTO "branches" ("id", "gym_id", "code", "name", "city", "is_primary")
     VALUES ($2::uuid, $1::uuid, 'PROF-B1', 'Downtown Main', 'Mumbai', true)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId],
  );
}
