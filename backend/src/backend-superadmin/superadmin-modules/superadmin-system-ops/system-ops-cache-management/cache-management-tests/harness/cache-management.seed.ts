// RESPONSIBILITY: Deterministic idempotent PG seed for cache-management tenant selection tests (Rule 0G-B).
// FLOW: Disposable PG 19 verification script -> seedCacheManagementPg(ds).

import type { DataSource } from 'typeorm';

/** Deterministic UUIDs for disposable PG verification of Unit 28. */
export const CACHE_SEED_IDS = Object.freeze({
  USER_ADMIN_ID: '99000000-0000-4000-8000-000000002881',
  GYM_ONE_ID: '99000000-0000-4000-8000-000000002811',
  GYM_TWO_ID: '99000000-0000-4000-8000-000000002812',
} as const);

/** Seeds active Superadmin user and 2 active gyms inside one idempotent transaction. */
export async function seedCacheManagementPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "users" ("id", "email", "password_hash", "full_name", "is_active")
       VALUES ($1::uuid, 'cache-admin@smartgym.test', 'scrypt_dummy_hash_never_used', 'Cache Admin', true)
       ON CONFLICT ("id") DO NOTHING`,
      [CACHE_SEED_IDS.USER_ADMIN_ID],
    );

    const gyms = [
      [
        CACHE_SEED_IDS.GYM_ONE_ID,
        'CCH-1',
        'cache-iron-gym',
        'Iron Core Cache Gym',
        'smart_gym_cache_1',
      ],
      [
        CACHE_SEED_IDS.GYM_TWO_ID,
        'CCH-2',
        'cache-pulse-gym',
        'Pulse Cache Studio',
        'smart_gym_cache_2',
      ],
    ] as const;

    for (const [id, code, slug, name, dbName] of gyms) {
      await manager.query(
        `INSERT INTO "platform_gyms" (
           "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email",
           "phone", "currency", "access_status", "subscription_state", "provisioning_status", "plan_label"
         )
         VALUES (
           $1::uuid, $2::varchar, $3::varchar, $4::varchar, $5::varchar, 'Cache Owner', $6::varchar,
           '+919000000028', 'INR', 'ACTIVE'::"platform_gyms_access_status_enum",
           'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'Pro'
         )
         ON CONFLICT ("id") DO NOTHING`,
        [id, code, slug, name, dbName, `${slug}@smartgym.test`],
      );
    }
  });
}
