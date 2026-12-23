// RESPONSIBILITY: Offline domain fixture + idempotent disposable PG 19 seed for settings-general (Rule 0G-B & Gate 8).
// FLOW: Unit specs -> buildPlatformSettingSeed(); PG harness -> seedPlatformSettingsPg(dataSource).

import { PlatformSettingDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-domain/superadmin-settings-general.domain';

import type { PlatformSettingDataType } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';
import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned solely by the settings-general disposable harness seed. */
export const SETTINGS_GENERAL_SEED_IDS = Object.freeze({
  MAINTENANCE_ID: '99000000-0000-4000-8000-000000002401',
  TRIAL_DAYS_ID: '99000000-0000-4000-8000-000000002402',
  WEBHOOK_SECRET_ID: '99000000-0000-4000-8000-000000002403',
  TAX_RATE_ID: '99000000-0000-4000-8000-000000002404',
} as const);

/** Deterministic domain fixture for offline unit tests. */
export function buildPlatformSettingSeed(
  overrides?: Partial<{
    id: string;
    key: string;
    valueJson: Record<string, unknown>;
    description: string | null;
    category: string;
    dataType: PlatformSettingDataType;
    isSensitiveFlag: boolean;
    hasEncryptedValue: boolean;
  }>,
): PlatformSettingDomainModel {
  const now = new Date('2026-12-23T12:00:00.000Z');
  return new PlatformSettingDomainModel(
    overrides?.id ?? SETTINGS_GENERAL_SEED_IDS.MAINTENANCE_ID,
    overrides?.key ?? 'PLATFORM_MAINTENANCE_MODE',
    overrides?.valueJson ?? { value: false },
    overrides?.description ?? 'Global maintenance mode toggle.',
    overrides?.category ?? 'System',
    overrides?.dataType ?? 'boolean',
    overrides?.isSensitiveFlag ?? false,
    overrides?.hasEncryptedValue ?? false,
    now,
    now,
  );
}

/** Seeds idempotent boolean, numeric, sensitive write-only, and legacy default_tax_rate rows in PG 19. */
export async function seedPlatformSettingsPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_settings"
         ("id", "setting_key", "setting_value_json", "description", "category", "data_type", "is_sensitive", "value_encrypted")
       VALUES
         ($1::uuid, 'PLATFORM_MAINTENANCE_MODE', '{"value":false}'::jsonb, 'Enable global maintenance mode', 'System', 'boolean', false, NULL),
         ($2::uuid, 'DEFAULT_TRIAL_DAYS', '{"value":14}'::jsonb, 'Default trial days for new gyms', 'Business', 'number', false, NULL),
         ($3::uuid, 'STRIPE_WEBHOOK_SECRET', '{}'::jsonb, 'Global Stripe webhook secret', 'Integrations', 'string', true, NULL),
         ($4::uuid, 'default_tax_rate', '{"taxRate":18}'::jsonb, 'Default platform GST percentage', 'Billing', 'number', false, NULL)
       ON CONFLICT ("id") DO NOTHING`,
      [
        SETTINGS_GENERAL_SEED_IDS.MAINTENANCE_ID,
        SETTINGS_GENERAL_SEED_IDS.TRIAL_DAYS_ID,
        SETTINGS_GENERAL_SEED_IDS.WEBHOOK_SECRET_ID,
        SETTINGS_GENERAL_SEED_IDS.TAX_RATE_ID,
      ],
    );
  });
}
