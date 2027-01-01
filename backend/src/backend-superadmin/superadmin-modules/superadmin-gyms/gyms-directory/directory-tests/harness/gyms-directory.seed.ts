// RESPONSIBILITY: Offline domain fixture + idempotent disposable PG seed helper for gyms-directory (Rule 0G-B & Gate 8).
// FLOW: Unit tests -> buildGymDomainSeed(); PG harness -> seedGymsDirectoryPg(dataSource).

import { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';

import {
  GymAccessStatus,
  GymBillingCycle,
  GymSubscriptionState,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';
import { SuperadminGymDomain } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-domain/superadmin-gym.domain';

import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned solely by the gyms-directory disposable harness seed. */
export const GYM_DIRECTORY_SEED_IDS = Object.freeze({
  PLAN_ANNUAL_ID: '99000000-0000-4000-8000-000000002001',
  PLAN_MONTHLY_ID: '99000000-0000-4000-8000-000000002002',
  GYM_ACTIVE_ID: '99000000-0000-4000-8000-000000002011',
  GYM_WILDCARD_ID: '99000000-0000-4000-8000-000000002012',
} as const);

/** Deterministic non-production domain fixture for isolated Jest tests. */
export function buildGymDomainSeed(
  provisioningStatus: TenantDbLifecycleStatus = TenantDbLifecycleStatus.REQUESTED,
): SuperadminGymDomain {
  const now = new Date('2026-12-23T10:00:00.000Z');
  return new SuperadminGymDomain(
    '550e8400-e29b-41d4-a716-446655440510',
    'GYM-TEST0001',
    'iron-temple',
    'Iron Temple',
    'tenant_iron_temple',
    'Aarav Mehta',
    'owner@irontemple.in',
    '9876543210',
    'INR',
    'Asia/Kolkata',
    GymBillingCycle.MONTHLY,
    GymAccessStatus.ACTIVE,
    GymSubscriptionState.TRIAL,
    provisioningStatus,
    'v1.0.0',
    'TRIAL',
    120,
    0,
    'Bengaluru',
    'Karnataka',
    null,
    null,
    null,
    new Date('2027-01-06T10:00:00.000Z'),
    now,
    now,
  );
}

/** Seeds idempotent SaaS plan options + platform_gyms rows for disposable PG 19 verification. */
export async function seedGymsDirectoryPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_saas_plans" (
         "id", "code", "name", "price_minor", "currency", "billing_cycle", "member_limit", "max_staff", "db_limit_gb", "binary_limit_gb", "is_active"
       ) VALUES
         ($1::uuid, 'DIRANNUAL', 'Annual Pro', 1200000::bigint, 'INR'::varchar, 'ANNUAL'::"plat_saas_plan_cycle_enum", 500, 15, 10.00, 20.00, true),
         ($2::uuid, 'DIRMONTH', 'Monthly Starter', 50000::bigint, 'INR'::varchar, 'MONTHLY'::"plat_saas_plan_cycle_enum", 150, 5, 2.00, 5.00, true)
       ON CONFLICT ("id") DO NOTHING`,
      [GYM_DIRECTORY_SEED_IDS.PLAN_ANNUAL_ID, GYM_DIRECTORY_SEED_IDS.PLAN_MONTHLY_ID],
    );

    await manager.query(
      `INSERT INTO "platform_gyms" (
         "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email", "phone",
         "currency", "access_status", "subscription_state", "provisioning_status", "plan_label", "member_count", "monthly_revenue_minor", "city", "state", "gst_number"
       ) VALUES
         ($1::uuid, 'GYMDIR01', 'dir-alpha', 'Alpha Arena', 'tenant_dir_alpha', 'Kabir Rao', 'kabir@alpha.test', '9800002001',
          'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'Annual Pro', 220, 100000, 'Mumbai', 'Maharashtra', '27ABCDE1234F1Z5'),
         ($2::uuid, 'GYMDIR02', 'dir-wild', '100% Fit_Club', 'tenant_dir_wild', 'Meera Jain', 'meera@fit.test', '9800002002',
          'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'TRIAL'::"platform_gyms_subscription_state_enum", 'REQUESTED'::"platform_gyms_provisioning_status_enum", 'TRIAL', 40, 0, NULL, NULL, NULL)
       ON CONFLICT ("id") DO NOTHING`,
      [GYM_DIRECTORY_SEED_IDS.GYM_ACTIVE_ID, GYM_DIRECTORY_SEED_IDS.GYM_WILDCARD_ID],
    );
  });
}
