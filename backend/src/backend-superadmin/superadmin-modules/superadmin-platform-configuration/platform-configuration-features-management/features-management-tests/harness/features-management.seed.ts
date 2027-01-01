// RESPONSIBILITY: Offline domain fixture + idempotent disposable PG seed for features-management (Rule 0G-B & Gate 8).
// FLOW: Unit tests -> buildFeatureFlagSeed(); PG harness -> seedFeaturesManagementPg(dataSource).

import { FeatureFlagDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-domain/superadmin-features-management.domain';

import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned solely by the features-management disposable harness seed. */
export const FEATURES_SEED_IDS = Object.freeze({
  GYM_ONE_ID: '99000000-0000-4000-8000-000000002101',
  GYM_TWO_ID: '99000000-0000-4000-8000-000000002102',
  FLAG_GLOBAL_ID: '99000000-0000-4000-8000-000000002111',
  FLAG_OVERRIDE_ID: '99000000-0000-4000-8000-000000002112',
  NOTE_PUBLISHED_ID: '99000000-0000-4000-8000-000000002121',
  USER_ID: '99000000-0000-4000-8000-000000002131',
} as const);

/** Deterministic domain fixture for offline unit tests. */
export function buildFeatureFlagSeed(
  overrides?: Partial<{
    id: string;
    flagKey: string;
    name: string;
    description: string;
    isGlobalEnabled: boolean;
    enabledTenantIds: string[];
  }>,
): FeatureFlagDomainModel {
  const now = new Date('2026-12-23T12:00:00.000Z');
  return new FeatureFlagDomainModel(
    overrides?.id ?? FEATURES_SEED_IDS.FLAG_GLOBAL_ID,
    overrides?.flagKey ?? 'ai_workout_coach',
    overrides?.name ?? 'AI Workout Coach',
    overrides?.description ?? 'Adaptive coaching suggestions',
    overrides?.isGlobalEnabled ?? false,
    overrides?.enabledTenantIds ?? [FEATURES_SEED_IDS.GYM_ONE_ID],
    now,
    now,
  );
}

/** Seeds idempotent gyms, global flag, canary override, release note, and user for disposable PG 19 proof. */
export async function seedFeaturesManagementPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "users" ("id", "email", "password_hash", "full_name", "is_active")
       VALUES ($1::uuid, 'features-sa@gymsmart.local', '$2b$10$hashFeat', 'Priya Superadmin', true)
       ON CONFLICT ("id") DO NOTHING`,
      [FEATURES_SEED_IDS.USER_ID],
    );
    await manager.query(
      `INSERT INTO "platform_gyms" (
         "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email", "phone",
         "currency", "access_status", "subscription_state", "provisioning_status", "plan_label"
       ) VALUES
         ($1::uuid, 'GYMFF01', 'ff-alpha', 'Alpha Fit', 'tenant_ff_alpha', 'Owner A', 'a@ff.test', '9800002101',
          'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'PRO'),
         ($2::uuid, 'GYMFF02', 'ff-beta', 'Beta Iron', 'tenant_ff_beta', 'Owner B', 'b@ff.test', '9800002102',
          'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'TRIAL'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'TRIAL')
       ON CONFLICT ("id") DO NOTHING`,
      [FEATURES_SEED_IDS.GYM_ONE_ID, FEATURES_SEED_IDS.GYM_TWO_ID],
    );
    await manager.query(
      `INSERT INTO "platform_feature_flags" ("id", "flag_key", "gym_id", "is_enabled", "description", "config_json")
       VALUES
         ($1::uuid, 'ai_workout_coach', NULL, false, 'Adaptive coaching suggestions', '{"name":"AI Workout Coach"}'::jsonb),
         ($2::uuid, 'ai_workout_coach', $3::uuid, true, NULL, '{}'::jsonb)
       ON CONFLICT ("id") DO NOTHING`,
      [
        FEATURES_SEED_IDS.FLAG_GLOBAL_ID,
        FEATURES_SEED_IDS.FLAG_OVERRIDE_ID,
        FEATURES_SEED_IDS.GYM_ONE_ID,
      ],
    );
    await manager.query(
      `INSERT INTO "platform_release_notes" ("id", "version", "title", "body", "published_at")
       VALUES ($1::uuid, 'v2.6.0', 'Canary Rollouts', 'Launched per-gym feature targeting.', '2026-12-20T10:00:00Z'::timestamptz)
       ON CONFLICT ("id") DO NOTHING`,
      [FEATURES_SEED_IDS.NOTE_PUBLISHED_ID],
    );
  });
}
