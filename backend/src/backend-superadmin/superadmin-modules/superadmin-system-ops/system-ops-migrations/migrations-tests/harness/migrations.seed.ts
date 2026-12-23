// RESPONSIBILITY: Deterministic idempotent PostgreSQL seeder for system-ops-migrations (Rule 0G-B, Gate 8).
// FLOW: Disposable PG 19 verification script -> seedMigrationsPg(ds) -> repeatable gym & run rows.

import type { DataSource } from 'typeorm';

/** Deterministic UUIDs for disposable PG verification of Unit 31. */
export const MIGRATIONS_SEED_IDS = Object.freeze({
  GYM_ONE_ID: '99000000-0000-4000-8000-000000003111',
  GYM_TWO_ID: '99000000-0000-4000-8000-000000003112',
  RUN_SUCCEEDED_ID: '99000000-0000-4000-8000-000000003131',
  RUN_FAILED_ID: '99000000-0000-4000-8000-000000003132',
  RUN_RUNNING_ID: '99000000-0000-4000-8000-000000003133',
} as const);

/** Seeds 2 active gyms and 3 historical migration runs (SUCCEEDED, FAILED with multi-line secret, RUNNING). */
export async function seedMigrationsPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const gyms = [
      [MIGRATIONS_SEED_IDS.GYM_ONE_ID, 'MIG-G1', 'mig-iron-peak', 'Iron Peak Gym', 'smart_gym_m1'],
      [
        MIGRATIONS_SEED_IDS.GYM_TWO_ID,
        'MIG-G2',
        'mig-pulse-hub',
        'Pulse Hub Studio',
        'smart_gym_m2',
      ],
    ] as const;

    for (const [id, code, slug, name, dbName] of gyms) {
      await manager.query(
        `INSERT INTO "platform_gyms" (
           "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email",
           "phone", "currency", "access_status", "subscription_state", "provisioning_status", "plan_label"
         )
         VALUES (
           $1::uuid, $2::varchar, $3::varchar, $4::varchar, $5::varchar, 'Seed Owner', $6::varchar,
           '+919000000031', 'INR', 'ACTIVE'::"platform_gyms_access_status_enum",
           'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'Pro'
         )
         ON CONFLICT ("id") DO NOTHING`,
        [id, code, slug, name, dbName, `${slug}@smartgym.test`],
      );
    }

    const runs = [
      [
        MIGRATIONS_SEED_IDS.RUN_SUCCEEDED_ID,
        MIGRATIONS_SEED_IDS.GYM_ONE_ID,
        'v1.4.0',
        'v1.5.0',
        'SUCCEEDED',
        null,
        120,
        118,
      ],
      [
        MIGRATIONS_SEED_IDS.RUN_FAILED_ID,
        MIGRATIONS_SEED_IDS.GYM_TWO_ID,
        'v1.4.0',
        'v1.5.0',
        'FAILED',
        'Lock timeout on attendance_logs\npassword=should_not_leak',
        60,
        59,
      ],
      [
        MIGRATIONS_SEED_IDS.RUN_RUNNING_ID,
        MIGRATIONS_SEED_IDS.GYM_ONE_ID,
        'v1.5.0',
        'v1.5.1',
        'RUNNING',
        null,
        10,
        null,
      ],
    ] as const;

    for (const [
      id,
      gymId,
      fromV,
      toV,
      status,
      errSummary,
      createdMinsAgo,
      finishedMinsAgo,
    ] of runs) {
      await manager.query(
        `INSERT INTO "platform_tenant_migration_runs" (
           "id", "created_at", "gym_id", "from_version", "to_version",
           "status", "error_summary", "finished_at"
         )
         VALUES (
           $1::uuid, now() - ($7::int * interval '1 minute'), $2::uuid, $3::varchar, $4::varchar,
           $5::plat_mig_run_status_enum, $6::text,
           CASE WHEN $8::int IS NULL THEN NULL ELSE now() - ($8::int * interval '1 minute') END
         )
         ON CONFLICT ("id") DO NOTHING`,
        [id, gymId, fromV, toV, status, errSummary, createdMinsAgo, finishedMinsAgo],
      );
    }
  });
}
