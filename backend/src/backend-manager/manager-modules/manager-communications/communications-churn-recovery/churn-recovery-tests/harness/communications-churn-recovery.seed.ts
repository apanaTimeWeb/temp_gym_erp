// RESPONSIBILITY: Idempotent local test seed helper for win_back_outreach rows (Gate 8, Rule 55).
// FLOW: Standalone harness / local QA -> idempotent INSERT ON CONFLICT DO NOTHING into TENANT_DB.win_back_outreach.

import { CHURN_RECOVERY_SEED_IDS } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-tests/fixtures/manager-communications-churn-recovery-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Inserts one deterministic idempotent win-back outreach record inside caller TX. */
export async function seedChurnRecoverySample(manager: EntityManager): Promise<void> {
  await manager.query(
    `INSERT INTO "win_back_outreach" (
      "id", "gym_id", "branch_id", "member_id", "member_name",
      "channel", "template_tier", "subject", "message", "status",
      "sent_by_id", "sent_by_name", "recipient_count", "sent_count",
      "delivered_count", "failed_count", "sent_at", "scheduled_at"
    ) VALUES (
      $1::uuid, $2::uuid, $3::uuid, $4::uuid, 'Ravi Shankar',
      'WHATSAPP', 'THIRTY_DAYS', NULL, 'Hi Ravi! Come back to GymSmart this week.', 'SCHEDULED',
      $5::uuid, 'Manager', 1, 0, 0, 0, now(), now()
    ) ON CONFLICT ("id") DO NOTHING`,
    [
      CHURN_RECOVERY_SEED_IDS.OUTREACH_ID,
      CHURN_RECOVERY_SEED_IDS.GYM_ID,
      CHURN_RECOVERY_SEED_IDS.BRANCH_ID,
      CHURN_RECOVERY_SEED_IDS.MEMBER_EXPIRED_ID,
      CHURN_RECOVERY_SEED_IDS.ACTOR_ID,
    ],
  );
}
