// RESPONSIBILITY: Idempotent local test seed helper for manager_campaigns rows (Gate 8, Rule 55).
// FLOW: Standalone harness / local QA -> idempotent INSERT ON CONFLICT DO NOTHING into TENANT_DB.manager_campaigns.

import { COMPOSE_SEED_IDS } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-tests/fixtures/manager-communications-compose-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Inserts one deterministic idempotent queued campaign inside caller TX. */
export async function seedComposeCampaignSample(manager: EntityManager): Promise<void> {
  await manager.query(
    `INSERT INTO "manager_campaigns" (
      "id", "gym_id", "branch_id", "title", "channel", "segment", "segment_label",
      "subject", "message", "status", "recipient_count", "sent_count",
      "delivered_count", "failed_count", "sent_by_id", "sent_by_name", "sent_at", "scheduled_at"
    ) VALUES (
      $1::uuid, $2::uuid, $3::uuid, 'Renewal Reminder', 'WHATSAPP', 'EXPIRING_7_DAYS', 'Expiring in 7 Days',
      NULL, 'Hi {name}! Your membership expires in 7 days.', 'SCHEDULED', 3, 0, 0, 0,
      $4::uuid, 'Manager', now(), now()
    ) ON CONFLICT ("id") DO NOTHING`,
    [
      COMPOSE_SEED_IDS.CAMPAIGN_ID,
      COMPOSE_SEED_IDS.GYM_ID,
      COMPOSE_SEED_IDS.BRANCH_ID,
      COMPOSE_SEED_IDS.ACTOR_ID,
    ],
  );
}
