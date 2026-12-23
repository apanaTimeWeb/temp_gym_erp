// RESPONSIBILITY: Provides deterministic, idempotent transactional seed helper for dashboard-overview harness (Rules 0G-B, 55, Gate 8).
// FLOW: Standalone disposable PG harness -> seedDashboardOverview(dataSource) -> INSERT ON CONFLICT DO NOTHING.

import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned solely by the dashboard-overview disposable harness seed. */
export const DASHBOARD_SEED_IDS = Object.freeze({
  PLAN_PRO_ID: '99000000-0000-4000-8000-000000001801',
  PLAN_ANNUAL_ID: '99000000-0000-4000-8000-000000001802',
  GYM_ACTIVE_ID: '99000000-0000-4000-8000-000000001811',
  GYM_TRIAL_ID: '99000000-0000-4000-8000-000000001812',
  GYM_SUSPENDED_ID: '99000000-0000-4000-8000-000000001813',
  SUB_MONTHLY_ID: '99000000-0000-4000-8000-000000001821',
  SUB_ANNUAL_ID: '99000000-0000-4000-8000-000000001822',
  INV_OVERDUE_ID: '99000000-0000-4000-8000-000000001831',
  INV_ISSUED_ID: '99000000-0000-4000-8000-000000001832',
} as const);

/**
 * Seeds deterministic plans, gyms (active, expiring trial, suspended), subscriptions, and invoices.
 * @param dataSource - Initialized disposable MASTER_DB PostgreSQL DataSource.
 */
export async function seedDashboardOverview(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_saas_plans" ("id", "code", "name", "price_minor", "currency", "billing_cycle")
       VALUES
         ($1::uuid, 'DASHPRO', 'Pro Monthly', 500000::bigint, 'INR'::varchar, 'MONTHLY'::"plat_saas_plan_cycle_enum"),
         ($2::uuid, 'DASHENT', 'Enterprise Annual', 1200000::bigint, 'INR'::varchar, 'ANNUAL'::"plat_saas_plan_cycle_enum")
       ON CONFLICT ("id") DO NOTHING`,
      [DASHBOARD_SEED_IDS.PLAN_PRO_ID, DASHBOARD_SEED_IDS.PLAN_ANNUAL_ID],
    );

    const now = new Date();
    const soon = new Date(now.getTime() + 3 * 86_400_000);
    await manager.query(
      `INSERT INTO "platform_gyms" (
         "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email", "phone",
         "currency", "access_status", "subscription_state", "provisioning_status", "plan_label",
         "member_count", "monthly_revenue_minor", "city", "state", "trial_ends_at"
       ) VALUES
         ($1::uuid, 'DASHG1', 'dashg1', 'Iron Core Gym', 'dash_gym_1', 'Aarav Mehta', 'aarav@ironcore.test', '9800000001',
          'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'Pro Monthly',
          200, 500000, 'Mumbai', 'Maharashtra', NULL),
         ($2::uuid, 'DASHG2', 'dashg2', 'Pulse Trial Hub', 'dash_gym_2', 'Diya Rao', 'diya@pulsetrial.test', '9800000002',
          'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'TRIAL'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'Trial',
          45, 0, 'Bengaluru', 'Karnataka', $4::timestamptz),
         ($3::uuid, 'DASHG3', 'dashg3', 'Paused Fitness', 'dash_gym_3', 'Kabir Sen', 'kabir@pausedfit.test', '9800000003',
          'INR'::varchar, 'INACTIVE'::"platform_gyms_access_status_enum", 'ACTIVE'::"platform_gyms_subscription_state_enum", 'SUSPENDED'::"platform_gyms_provisioning_status_enum", 'Enterprise Annual',
          80, 100000, 'Delhi', 'Delhi', NULL)
       ON CONFLICT ("id") DO NOTHING`,
      [
        DASHBOARD_SEED_IDS.GYM_ACTIVE_ID,
        DASHBOARD_SEED_IDS.GYM_TRIAL_ID,
        DASHBOARD_SEED_IDS.GYM_SUSPENDED_ID,
        soon,
      ],
    );

    const startsAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
    const expiresAt = new Date(Date.UTC(now.getUTCFullYear() + 1, now.getUTCMonth(), 1));
    await manager.query(
      `INSERT INTO "platform_saas_subscriptions" (
         "id", "gym_id", "plan_id", "status", "starts_at", "expires_at", "amount_minor", "currency"
       ) VALUES
         ($1::uuid, $3::uuid, $5::uuid, 'ACTIVE'::"plat_saas_sub_status_enum", $7::timestamptz, $8::timestamptz, 500000, 'INR'::varchar),
         ($2::uuid, $4::uuid, $6::uuid, 'ACTIVE'::"plat_saas_sub_status_enum", $7::timestamptz, $8::timestamptz, 1200000, 'INR'::varchar)
       ON CONFLICT ("id") DO NOTHING`,
      [
        DASHBOARD_SEED_IDS.SUB_MONTHLY_ID,
        DASHBOARD_SEED_IDS.SUB_ANNUAL_ID,
        DASHBOARD_SEED_IDS.GYM_ACTIVE_ID,
        DASHBOARD_SEED_IDS.GYM_SUSPENDED_ID,
        DASHBOARD_SEED_IDS.PLAN_PRO_ID,
        DASHBOARD_SEED_IDS.PLAN_ANNUAL_ID,
        startsAt,
        expiresAt,
      ],
    );

    await manager.query(
      `INSERT INTO "platform_saas_invoices" (
         "id", "gym_id", "subscription_id", "invoice_number", "subtotal_minor", "total_minor", "currency", "status"
       ) VALUES
         ($1::uuid, $3::uuid, $4::uuid, 'INV-DASH-OVER-1', 500000::bigint, 500000::bigint, 'INR'::varchar, 'OVERDUE'::"plat_saas_inv_status_enum"),
         ($2::uuid, $3::uuid, $4::uuid, 'INV-DASH-ISS-1', 250000::bigint, 250000::bigint, 'INR'::varchar, 'ISSUED'::"plat_saas_inv_status_enum")
       ON CONFLICT ("id") DO NOTHING`,
      [
        DASHBOARD_SEED_IDS.INV_OVERDUE_ID,
        DASHBOARD_SEED_IDS.INV_ISSUED_ID,
        DASHBOARD_SEED_IDS.GYM_ACTIVE_ID,
        DASHBOARD_SEED_IDS.SUB_MONTHLY_ID,
      ],
    );
  });
}
