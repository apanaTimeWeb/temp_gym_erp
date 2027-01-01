// RESPONSIBILITY: Idempotent disposable-DB test seed for settings-management (zero production fake users).
// FLOW: Local PG integration test -> seedSettingsTestRows(manager, gymId) -> deterministic tenant_settings rows.

import type { EntityManager } from 'typeorm';

/** Inserts deterministic sample settings rows for one test gym idempotently. */
export async function seedSettingsTestRows(
  manager: EntityManager,
  gymId: string,
  encryptedApiKey: string,
): Promise<void> {
  const entries: ReadonlyArray<{ key: string; value: Record<string, unknown> }> = [
    {
      key: 'profile',
      value: {
        gymName: 'Disposable Test Gym',
        ownerName: 'Test Owner',
        phone: '9876543210',
        email: 'owner@test.example',
        city: 'Mumbai',
      },
    },
    {
      key: 'integration',
      value: {
        memberAppEnabled: true,
        apiKeyEncrypted: encryptedApiKey,
      },
    },
    {
      key: 'general',
      value: {
        timezone: 'Asia/Kolkata',
        language: 'en',
        dateFormat: 'DD/MM/YYYY',
        twoFactorAuth: true,
      },
    },
  ];

  for (const entry of entries) {
    await manager.query(
      `INSERT INTO "tenant_settings" ("gym_id", "branch_id", "setting_key", "setting_value_json", "business_timezone")
       VALUES ($1::uuid, NULL, $2::varchar, $3::jsonb, 'Asia/Kolkata')
       ON CONFLICT ("gym_id", "setting_key") WHERE "deleted_at" IS NULL DO NOTHING`,
      [gymId, entry.key, JSON.stringify(entry.value)],
    );
  }
}
