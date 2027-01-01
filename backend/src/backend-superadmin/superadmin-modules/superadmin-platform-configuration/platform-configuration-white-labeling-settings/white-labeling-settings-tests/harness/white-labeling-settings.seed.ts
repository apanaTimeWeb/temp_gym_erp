// RESPONSIBILITY: Offline domain fixture + idempotent disposable PG 19 seed for white-labeling-settings (Rule 0G-B).
// FLOW: Unit specs -> buildCustomDomainSeed(); PG harness -> seedWhiteLabelDomainsPg(dataSource).

import {
  PlatformDomainSslStatus,
  PlatformDomainStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.enums';
import { CustomDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-domain/superadmin-white-labeling-settings.domain';

import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned solely by the white-labeling-settings disposable harness seed. */
export const WHITE_LABEL_SEED_IDS = Object.freeze({
  GYM_ID: '99000000-0000-4000-8000-000000002591',
  DOMAIN_ACTIVE_ID: '99000000-0000-4000-8000-000000002501',
  DOMAIN_PENDING_ID: '99000000-0000-4000-8000-000000002502',
  DOMAIN_DISABLED_ID: '99000000-0000-4000-8000-000000002503',
} as const);

/** Deterministic domain fixture for offline unit tests. */
export function buildCustomDomainSeed(
  overrides?: Partial<{
    id: string;
    gymId: string;
    gymName: string;
    domain: string;
    status: PlatformDomainStatus;
    sslStatus: PlatformDomainSslStatus;
    logoUrl: string | null;
    primaryColor: string | null;
  }>,
): CustomDomainModel {
  const now = new Date('2026-12-23T12:00:00.000Z');
  return new CustomDomainModel(
    overrides?.id ?? WHITE_LABEL_SEED_IDS.DOMAIN_ACTIVE_ID,
    overrides?.gymId ?? WHITE_LABEL_SEED_IDS.GYM_ID,
    overrides?.gymName ?? 'Titan Fitness',
    overrides?.domain ?? 'titan.example.test',
    overrides?.status ?? PlatformDomainStatus.VERIFIED,
    overrides?.sslStatus ?? PlatformDomainSslStatus.ISSUED,
    overrides?.logoUrl === undefined ? 'https://cdn.example.test/titan.png' : overrides.logoUrl,
    overrides?.primaryColor === undefined ? '#D32F2F' : overrides.primaryColor,
    now,
    now,
  );
}

/** Seeds idempotent gym + 3 custom domains (VERIFIED, PENDING, DISABLED) for live PG 19 proof. */
export async function seedWhiteLabelDomainsPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_gyms" (
         "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email", "phone",
         "currency", "access_status", "subscription_state", "provisioning_status", "plan_label"
       ) VALUES (
         $1::uuid, 'GYMWL25', 'titan-fitness-25', 'Titan Fitness_50%', 'tenant_wl_25', 'Owner 25', 'owner25@titan.test', '9800002501',
         'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'PRO'
       ) ON CONFLICT ("id") DO NOTHING`,
      [WHITE_LABEL_SEED_IDS.GYM_ID],
    );
    await manager.query(
      `INSERT INTO "platform_custom_domains"
         ("id", "gym_id", "domain", "status", "ssl_status", "logo_url", "primary_color", "verified_at")
       VALUES
         ($1::uuid, $4::uuid, 'titan.example.test', 'VERIFIED', 'ISSUED', 'https://cdn.example.test/titan.png', '#D32F2F', '2026-12-20T10:00:00Z'::timestamptz),
         ($2::uuid, $4::uuid, 'pending.example.test', 'PENDING', 'PENDING', NULL, NULL, NULL),
         ($3::uuid, $4::uuid, 'disabled.example.test', 'DISABLED', 'FAILED', NULL, NULL, NULL)
       ON CONFLICT ("id") DO NOTHING`,
      [
        WHITE_LABEL_SEED_IDS.DOMAIN_ACTIVE_ID,
        WHITE_LABEL_SEED_IDS.DOMAIN_PENDING_ID,
        WHITE_LABEL_SEED_IDS.DOMAIN_DISABLED_ID,
        WHITE_LABEL_SEED_IDS.GYM_ID,
      ],
    );
  });
}
