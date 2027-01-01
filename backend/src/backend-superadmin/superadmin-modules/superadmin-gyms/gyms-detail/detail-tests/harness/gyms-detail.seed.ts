// RESPONSIBILITY: Offline row fixture + idempotent disposable PG seed helper for gyms-detail (Rule 0G-B & Gate 8).
// FLOW: Unit tests -> buildGymDetailRowSeed(); PG harness -> seedGymsDetailPg(dataSource).

import type { GymDetailAggregateBundle } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';
import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned solely by the gyms-detail disposable harness seed. */
export const GYM_DETAIL_SEED_IDS = Object.freeze({
  PLAN_ID: '99000000-0000-4000-8000-000000001901',
  GYM_ID: '99000000-0000-4000-8000-000000001911',
  GYM_EMPTY_ID: '99000000-0000-4000-8000-000000001912',
  SUB_ID: '99000000-0000-4000-8000-000000001921',
  INV_FAILED_ID: '99000000-0000-4000-8000-000000001931',
  INV_PAID_DISC_ID: '99000000-0000-4000-8000-000000001932',
  USAGE_MEM_ID: '99000000-0000-4000-8000-000000001941',
  USAGE_STAFF_ID: '99000000-0000-4000-8000-000000001942',
  TKT_OPEN_ID: '99000000-0000-4000-8000-000000001951',
  TKT_RESOLVED_ID: '99000000-0000-4000-8000-000000001952',
  EVT_ID: '99000000-0000-4000-8000-000000001961',
} as const);

/** Deterministic non-production aggregate fixture for gyms-detail offline unit tests. */
export function buildGymDetailRowSeed(): GymDetailAggregateBundle {
  return {
    gym: {
      id: '550e8400-e29b-41d4-a716-446655440510',
      gym_name: 'Iron Temple',
      access_status: 'ACTIVE',
      subscription_state: 'ACTIVE',
      owner_name: 'Aarav Mehta',
      owner_email: 'owner@irontemple.in',
      phone: '9876543210',
      created_at: new Date('2026-12-23T10:00:00.000Z'),
      address: 'Koramangala',
      city: 'Bengaluru',
      state: 'Karnataka',
      postal_code: '560034',
      gst_number: '29ABCDE1234F1Z5',
      trial_ends_at: null,
      member_count: 150,
      monthly_revenue_minor: 500000,
      currency: 'INR',
      plan_label: 'PRO',
      schema_version: 'v1.0.0',
    },
    activities: [
      {
        event_type: 'PROVISIONED',
        to_value: 'REQUESTED',
        created_at: new Date('2026-12-23T10:00:00.000Z'),
      },
    ],
    subscription: {
      plan_name: 'Pro Monthly',
      billing_cycle: 'MONTHLY',
      starts_at: new Date('2026-11-01T00:00:00.000Z'),
      expires_at: new Date('2027-11-01T00:00:00.000Z'),
      monthly_amount_minor: '500000',
      currency: 'INR',
      member_limit: 300,
      max_staff: 10,
      db_limit_gb: '5.00',
      binary_limit_gb: '10.00',
    },
    billing: {
      failed_payments: 1,
      has_discount: true,
      next_due_at: new Date('2027-01-01T00:00:00.000Z'),
    },
    usageMeters: [
      { metric_key: 'active_members', metric_value: '150' },
      { metric_key: 'staff_count', metric_value: '4' },
    ],
    support: {
      open_tickets: 1,
      avg_response_hours: '6.5',
    },
  };
}

/** Seeds deterministic multi-table MASTER_DB rows for disposable PG 19 verification. */
export async function seedGymsDetailPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_saas_plans" (
         "id", "code", "name", "price_minor", "currency", "billing_cycle", "member_limit", "max_staff", "db_limit_gb", "binary_limit_gb"
       ) VALUES ($1::uuid, 'GYMDETPRO', 'Pro Detail Plan', 1200000::bigint, 'INR'::varchar, 'ANNUAL'::"plat_saas_plan_cycle_enum", 300, 10, 5.00, 10.00)
       ON CONFLICT ("id") DO NOTHING`,
      [GYM_DETAIL_SEED_IDS.PLAN_ID],
    );
    await manager.query(
      `INSERT INTO "platform_gyms" (
         "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email", "phone",
         "currency", "access_status", "subscription_state", "provisioning_status", "plan_label", "member_count", "monthly_revenue_minor", "city", "state"
       ) VALUES
         ($1::uuid, 'GYMDET1', 'gymdet1', 'Titanium Club', 'gym_det_1', 'Riya Shah', 'riya@titanium.test', '9800001901',
          'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'PRO', 150, 100000, 'Pune', 'Maharashtra'),
         ($2::uuid, 'GYMDET2', 'gymdet2', 'Fresh Empty Gym', 'gym_det_2', 'Dev Patel', 'dev@fresh.test', '9800001902',
          'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'TRIAL'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'TRIAL', 0, 0, 'Surat', 'Gujarat')
       ON CONFLICT ("id") DO NOTHING`,
      [GYM_DETAIL_SEED_IDS.GYM_ID, GYM_DETAIL_SEED_IDS.GYM_EMPTY_ID],
    );
    await manager.query(
      `INSERT INTO "platform_gym_lifecycle_events" ("id", "gym_id", "event_type", "to_value", "actor_id", "actor_name")
       VALUES ($1::uuid, $2::uuid, 'STATUS_CHANGED', 'ACTIVE', 'system-seed', 'System')
       ON CONFLICT ("id") DO NOTHING`,
      [GYM_DETAIL_SEED_IDS.EVT_ID, GYM_DETAIL_SEED_IDS.GYM_ID],
    );
    await manager.query(
      `INSERT INTO "platform_saas_subscriptions" ("id", "gym_id", "plan_id", "status", "starts_at", "expires_at", "amount_minor", "currency")
       VALUES ($1::uuid, $2::uuid, $3::uuid, 'ACTIVE'::"plat_saas_sub_status_enum", '2026-10-01T00:00:00Z'::timestamptz, '2027-10-01T00:00:00Z'::timestamptz, 1200000, 'INR'::varchar)
       ON CONFLICT ("id") DO NOTHING`,
      [GYM_DETAIL_SEED_IDS.SUB_ID, GYM_DETAIL_SEED_IDS.GYM_ID, GYM_DETAIL_SEED_IDS.PLAN_ID],
    );
    await manager.query(
      `INSERT INTO "platform_saas_invoices" ("id", "gym_id", "subscription_id", "invoice_number", "subtotal_minor", "discount_minor", "total_minor", "currency", "status", "due_at")
       VALUES
         ($1::uuid, $3::uuid, $4::uuid, 'INV-DET-OV-1', 100000::bigint, 0::bigint, 100000::bigint, 'INR'::varchar, 'OVERDUE'::"plat_saas_inv_status_enum", '2026-12-30T00:00:00Z'::timestamptz),
         ($2::uuid, $3::uuid, $4::uuid, 'INV-DET-PD-1', 100000::bigint, 10000::bigint, 90000::bigint, 'INR'::varchar, 'PAID'::"plat_saas_inv_status_enum", NULL)
       ON CONFLICT ("id") DO NOTHING`,
      [
        GYM_DETAIL_SEED_IDS.INV_FAILED_ID,
        GYM_DETAIL_SEED_IDS.INV_PAID_DISC_ID,
        GYM_DETAIL_SEED_IDS.GYM_ID,
        GYM_DETAIL_SEED_IDS.SUB_ID,
      ],
    );
    await manager.query(
      `INSERT INTO "platform_usage_meters" ("id", "gym_id", "metric_key", "metric_value", "period_date")
       VALUES
         ($1::uuid, $3::uuid, 'active_members', 150::bigint, '2026-12-20'::date),
         ($2::uuid, $3::uuid, 'staff_count', 4::bigint, '2026-12-20'::date)
       ON CONFLICT ("id") DO NOTHING`,
      [
        GYM_DETAIL_SEED_IDS.USAGE_MEM_ID,
        GYM_DETAIL_SEED_IDS.USAGE_STAFF_ID,
        GYM_DETAIL_SEED_IDS.GYM_ID,
      ],
    );
    await manager.query(
      `INSERT INTO "platform_support_tickets" ("id", "gym_id", "subject", "status", "created_at", "resolved_at")
       VALUES
         ($1::uuid, $3::uuid, 'Login issue', 'OPEN'::"plat_tkt_status_enum", '2026-12-20T08:00:00Z'::timestamptz, NULL),
         ($2::uuid, $3::uuid, 'Invoice copy', 'RESOLVED'::"plat_tkt_status_enum", '2026-12-19T08:00:00Z'::timestamptz, '2026-12-19T14:00:00Z'::timestamptz)
       ON CONFLICT ("id") DO NOTHING`,
      [
        GYM_DETAIL_SEED_IDS.TKT_OPEN_ID,
        GYM_DETAIL_SEED_IDS.TKT_RESOLVED_ID,
        GYM_DETAIL_SEED_IDS.GYM_ID,
      ],
    );
  });
}
