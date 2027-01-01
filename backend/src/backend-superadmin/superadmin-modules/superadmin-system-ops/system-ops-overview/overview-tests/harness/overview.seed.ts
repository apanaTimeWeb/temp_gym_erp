// RESPONSIBILITY: Deterministic idempotent PostgreSQL seeder for system-ops-overview (Rule 0G-B, Gate 8).
// FLOW: Disposable PG 19 verification script -> seedOverviewPg(ds) -> repeatable cross-table summary rows.

import type { DataSource } from 'typeorm';

/** Deterministic UUIDs for disposable PG verification of Unit 32. */
export const OVERVIEW_SEED_IDS = Object.freeze({
  GYM_ID: '99000000-0000-4000-8000-000000003211',
  JOB_PENDING_ID: '99000000-0000-4000-8000-000000003221',
  BACKUP_ID: '99000000-0000-4000-8000-000000003231',
  RUN_OLD_FAIL_ID: '99000000-0000-4000-8000-000000003241',
  RUN_LATEST_OK_ID: '99000000-0000-4000-8000-000000003242',
} as const);

/** Seeds 1 active gym, 1 PENDING outbox event, 1 fresh COMPLETED backup, and 2 runs (old FAILED -> latest SUCCEEDED). */
export async function seedOverviewPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_gyms" (
         "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email",
         "phone", "currency", "access_status", "subscription_state", "provisioning_status", "plan_label"
       )
       VALUES (
         $1::uuid, 'OVR-G1', 'ovr-gym', 'Overview Test Gym', 'smart_gym_ovr', 'Owner', 'ovr@smartgym.test',
         '+919000000032', 'INR', 'ACTIVE'::"platform_gyms_access_status_enum",
         'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'Pro'
       )
       ON CONFLICT ("id") DO NOTHING`,
      [OVERVIEW_SEED_IDS.GYM_ID],
    );

    await manager.query(
      `INSERT INTO "events_outbox" (
         "id", "event_id", "event_name", "event_version", "gym_id",
         "branch_id", "aggregate_id", "correlation_id", "occurred_at",
         "payload", "status", "attempts", "published_at", "last_error"
       )
       VALUES (
         $1::uuid, $1::uuid, 'billing.invoice.generate', 1, $2::uuid,
         NULL, $1::uuid, $1::uuid, now() - interval '5 minutes',
         '{}'::jsonb, 'PENDING'::events_outbox_status_enum, 0, NULL, NULL
       )
       ON CONFLICT ("id") DO NOTHING`,
      [OVERVIEW_SEED_IDS.JOB_PENDING_ID, OVERVIEW_SEED_IDS.GYM_ID],
    );

    await manager.query(
      `INSERT INTO "platform_backups" (
         "id", "gym_id", "schedule_id", "database_name", "object_key",
         "storage_ready", "status", "size_bytes", "completed_at"
       )
       VALUES (
         $1::uuid, $2::uuid, NULL, 'smart_gym_ovr', 'backups/verified/ovr.dump',
         true, 'COMPLETED'::plat_backup_status_enum, 1024, now() - interval '2 hours'
       )
       ON CONFLICT ("id") DO NOTHING`,
      [OVERVIEW_SEED_IDS.BACKUP_ID, OVERVIEW_SEED_IDS.GYM_ID],
    );

    await manager.query(
      `INSERT INTO "platform_tenant_migration_runs" (
         "id", "created_at", "gym_id", "from_version", "to_version", "status", "finished_at"
       )
       VALUES
         ($1::uuid, now() - interval '2 hours', $3::uuid, 'v1.0.0', 'v1.1.0', 'FAILED'::plat_mig_run_status_enum, now() - interval '119 minutes'),
         ($2::uuid, now() - interval '30 minutes', $3::uuid, 'v1.0.0', 'v1.1.0', 'SUCCEEDED'::plat_mig_run_status_enum, now() - interval '29 minutes')
       ON CONFLICT ("id") DO NOTHING`,
      [
        OVERVIEW_SEED_IDS.RUN_OLD_FAIL_ID,
        OVERVIEW_SEED_IDS.RUN_LATEST_OK_ID,
        OVERVIEW_SEED_IDS.GYM_ID,
      ],
    );
  });
}
