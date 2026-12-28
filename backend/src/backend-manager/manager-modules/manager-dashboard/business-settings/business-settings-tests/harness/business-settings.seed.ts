// RESPONSIBILITY: Idempotent local test seed helper for manager-namespaced tenant_settings rows (Rule 55).
// FLOW: Standalone harness / local QA -> idempotent INSERT ON CONFLICT DO NOTHING into TENANT_DB.tenant_settings.

import { BUSINESS_SETTINGS_SECTION_KEYS } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';
import { BUSINESS_SETTINGS_SEED_IDS } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-tests/fixtures/manager-business-settings-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Inserts one deterministic idempotent manager_preferences section row for local test runs. */
export async function seedManagerBusinessSettingsSample(manager: EntityManager): Promise<void> {
  await manager.query(
    `INSERT INTO "tenant_settings" (
       "gym_id", "branch_id", "setting_key", "setting_value_json", "business_timezone"
     ) VALUES (
       $1::uuid, NULL, $2::varchar, $3::jsonb, 'Asia/Kolkata'
     ) ON CONFLICT ("gym_id", "setting_key") WHERE "deleted_at" IS NULL DO NOTHING`,
    [
      BUSINESS_SETTINGS_SEED_IDS.GYM_ID,
      BUSINESS_SETTINGS_SECTION_KEYS.PREFERENCES,
      JSON.stringify({
        language: 'en-US',
        timezone: 'Asia/Kolkata',
        pushNotificationsEnabled: true,
        emailDailyReports: false,
      }),
    ],
  );
}
