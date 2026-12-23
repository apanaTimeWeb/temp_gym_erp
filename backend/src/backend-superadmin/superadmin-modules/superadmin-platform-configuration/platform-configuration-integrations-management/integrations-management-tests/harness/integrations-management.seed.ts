// RESPONSIBILITY: Idempotent disposable PG 19 seed helper for integrations-management (Rule 0G-B & Gate 8).
// FLOW: verify-integrations-management-pg.js -> seedIntegrationsManagementPg(dataSource).

import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned solely by the integrations-management disposable harness seed. */
export const INTEGRATIONS_SEED_IDS = Object.freeze({
  GYM_ID: '99000000-0000-4000-8000-000000002201',
  INTEGRATION_STRIPE_ID: '99000000-0000-4000-8000-000000002211',
  WEBHOOK_OUTBOX_ID: '99000000-0000-4000-8000-000000002221',
  WEBHOOK_EVENT_ID: '99000000-0000-4000-8000-000000002222',
} as const);

/** Seeds deterministic gym, Stripe integration (with dummy encrypted secret), and webhook outbox row. */
export async function seedIntegrationsManagementPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_gyms" (
         "id", "code", "slug", "gym_name", "db_name", "owner_name", "owner_email", "phone",
         "currency", "access_status", "subscription_state", "provisioning_status", "plan_label"
       ) VALUES (
         $1::uuid, 'GYMINT1', 'int-alpha', 'Pulse Gym', 'tenant_int_alpha', 'Owner P', 'p@pulse.test', '9800002201',
         'INR'::varchar, 'ACTIVE'::"platform_gyms_access_status_enum", 'ACTIVE'::"platform_gyms_subscription_state_enum", 'ACTIVE'::"platform_gyms_provisioning_status_enum", 'PRO'
       ) ON CONFLICT ("id") DO NOTHING`,
      [INTEGRATIONS_SEED_IDS.GYM_ID],
    );
    await manager.query(
      `INSERT INTO "platform_integrations" ("id", "provider_key", "display_name", "is_enabled", "config_json", "api_secret_encrypted")
       VALUES (
         $1::uuid, 'stripe', 'Stripe Payments', true,
         '{"type":"PAYMENT","status":"CONNECTED","health":99,"failedEvents":1,"lastEvent":"2026-12-23T10:00:00.000Z"}'::jsonb,
         'v1:dummyiv:dummytag:dummyciphertext'
       ) ON CONFLICT ("id") DO NOTHING`,
      [INTEGRATIONS_SEED_IDS.INTEGRATION_STRIPE_ID],
    );
    await manager.query(
      `INSERT INTO "events_outbox" ("id", "event_id", "event_name", "event_version", "gym_id", "aggregate_id", "correlation_id", "occurred_at", "published_at", "payload", "status", "attempts")
       VALUES (
         $1::uuid, $2::uuid, 'WEBHOOK.STRIPE.CHARGE_SUCCEEDED', 1, $3::uuid, $1::uuid, '99000000-0000-4000-8000-000000002223'::uuid,
         '2026-12-23T10:00:00.000Z'::timestamptz, '2026-12-23T10:00:00.145Z'::timestamptz,
         '{}'::jsonb, 'PUBLISHED'::"events_outbox_status_enum", 1
       ) ON CONFLICT ("id") DO NOTHING`,
      [
        INTEGRATIONS_SEED_IDS.WEBHOOK_OUTBOX_ID,
        INTEGRATIONS_SEED_IDS.WEBHOOK_EVENT_ID,
        INTEGRATIONS_SEED_IDS.GYM_ID,
      ],
    );
  });
}
