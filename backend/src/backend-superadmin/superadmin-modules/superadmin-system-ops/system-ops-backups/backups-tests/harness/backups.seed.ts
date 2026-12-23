// RESPONSIBILITY: Deterministic idempotent PostgreSQL seeder for system-ops-backups (Rule 0G-B, Gate 8).
// FLOW: Disposable PG 19 verification script -> seedBackupsPg(ds) -> repeatable backup/schedule/restore fixtures.

import type { DataSource } from 'typeorm';

/** Deterministic UUIDs for disposable PG verification of Unit 27. */
export const BACKUPS_SEED_IDS = Object.freeze({
  USER_ADMIN_ID: '99000000-0000-4000-8000-000000002781',
  GYM_HEALTHY_ID: '99000000-0000-4000-8000-000000002711',
  GYM_STALE_ID: '99000000-0000-4000-8000-000000002712',
  GYM_FAILED_ID: '99000000-0000-4000-8000-000000002713',
  SCHEDULE_GLOBAL_ID: '99000000-0000-4000-8000-000000002721',
  BACKUP_READY_ID: '99000000-0000-4000-8000-000000002731',
  BACKUP_NO_OBJ_ID: '99000000-0000-4000-8000-000000002732',
  BACKUP_FAILED_ID: '99000000-0000-4000-8000-000000002733',
  BACKUP_PENDING_ID: '99000000-0000-4000-8000-000000002734',
  RESTORE_RUN_ID: '99000000-0000-4000-8000-000000002741',
} as const);

/** Seeds active admin, 3 gyms, global schedule, 4 backups (incl. wildcard name), and 1 restore run in one transaction. */
export async function seedBackupsPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "users" ("id", "email", "password_hash", "full_name", "is_active")
       VALUES ($1::uuid, $2::varchar, $3::varchar, $4::varchar, true)
       ON CONFLICT ("id") DO NOTHING`,
      [
        BACKUPS_SEED_IDS.USER_ADMIN_ID,
        'backups-seed-admin@smartgym.test',
        'scrypt_dummy_hash_never_used',
        'Backups Seed Admin',
      ],
    );

    const gyms = [
      [
        BACKUPS_SEED_IDS.GYM_HEALTHY_ID,
        'BKP-H1',
        'bkp-iron-core',
        'Iron Core 100% Gym',
        'smart_gym_bkp_iron',
      ],
      [
        BACKUPS_SEED_IDS.GYM_STALE_ID,
        'BKP-S1',
        'bkp-prime-motion',
        'Prime Motion Studio',
        'smart_gym_bkp_prime',
      ],
      [
        BACKUPS_SEED_IDS.GYM_FAILED_ID,
        'BKP-F1',
        'bkp-old-town',
        'Old Town Gym',
        'smart_gym_bkp_old',
      ],
    ] as const;

    for (const [id, code, slug, name, dbName] of gyms) {
      await manager.query(
        `INSERT INTO "platform_gyms" (
           "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email",
           "phone", "currency", "access_status", "subscription_state", "provisioning_status", "plan_label"
         )
         VALUES (
           $1::uuid, $2::varchar, $3::varchar, $4::varchar, $5::varchar, 'Owner Seed', $6::varchar,
           '+919000000027', 'INR', 'ACTIVE'::"platform_gyms_access_status_enum",
           'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'Pro'
         )
         ON CONFLICT ("id") DO NOTHING`,
        [id, code, slug, name, dbName, `${slug}@smartgym.test`],
      );
    }

    await manager.query(
      `INSERT INTO "platform_backup_schedules" ("id", "gym_id", "name", "cron_expr", "retention_days", "is_enabled")
       VALUES ($1::uuid, NULL, 'Global Automated Backup', '0 2 * * *', 30, true)
       ON CONFLICT ("id") DO NOTHING`,
      [BACKUPS_SEED_IDS.SCHEDULE_GLOBAL_ID],
    );

    const backups = [
      [
        BACKUPS_SEED_IDS.BACKUP_READY_ID,
        BACKUPS_SEED_IDS.GYM_HEALTHY_ID,
        'smart_gym_bkp_iron',
        'backups/verified/iron-core.dump',
        true,
        'COMPLETED',
        String(256 * 1024 * 1024),
        2,
      ],
      [
        BACKUPS_SEED_IDS.BACKUP_NO_OBJ_ID,
        BACKUPS_SEED_IDS.GYM_STALE_ID,
        'smart_gym_bkp_prime',
        'backups/pending/prime-no-upload.dump',
        false,
        'COMPLETED',
        String(128 * 1024 * 1024),
        30,
      ],
      [
        BACKUPS_SEED_IDS.BACKUP_FAILED_ID,
        BACKUPS_SEED_IDS.GYM_FAILED_ID,
        'smart_gym_bkp_old',
        'backups/pending/old-town-failed.dump',
        false,
        'FAILED',
        '0',
        60,
      ],
      [
        BACKUPS_SEED_IDS.BACKUP_PENDING_ID,
        null,
        'MASTER_DB',
        'backups/pending/master-queued.dump',
        false,
        'PENDING',
        '0',
        1,
      ],
    ] as const;

    for (const [id, gymId, dbName, objectKey, ready, status, sizeBytes, hoursAgo] of backups) {
      await manager.query(
        `INSERT INTO "platform_backups" (
           "id", "gym_id", "schedule_id", "database_name", "object_key",
           "storage_ready", "status", "size_bytes", "completed_at"
         )
         VALUES (
           $1::uuid, $2::uuid, $3::uuid, $4::varchar, $5::varchar,
           $6::boolean, $7::plat_backup_status_enum, $8::bigint,
           CASE WHEN $9::text = 'COMPLETED' THEN now() - ($10::int * interval '1 hour') ELSE NULL END
         )
         ON CONFLICT ("id") DO NOTHING`,
        [
          id,
          gymId,
          BACKUPS_SEED_IDS.SCHEDULE_GLOBAL_ID,
          dbName,
          objectKey,
          ready,
          status,
          sizeBytes,
          status,
          hoursAgo,
        ],
      );
    }

    await manager.query(
      `INSERT INTO "platform_backup_restore_runs" (
         "id", "backup_id", "gym_id", "scope", "status", "duration_minutes",
         "requested_by_user_id", "completed_at"
       )
       VALUES (
         $1::uuid, $2::uuid, $3::uuid, 'Iron Core 100% Gym',
         'PASSED'::plat_backup_restore_status_enum, 18, $4::uuid, now() - interval '6 hours'
       )
       ON CONFLICT ("id") DO NOTHING`,
      [
        BACKUPS_SEED_IDS.RESTORE_RUN_ID,
        BACKUPS_SEED_IDS.BACKUP_READY_ID,
        BACKUPS_SEED_IDS.GYM_HEALTHY_ID,
        BACKUPS_SEED_IDS.USER_ADMIN_ID,
      ],
    );
  });
}
