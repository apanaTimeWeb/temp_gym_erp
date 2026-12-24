// RESPONSIBILITY: Repeat-safe disposable MASTER_DB seed helper for platform_saas_subscriptions overview verification.
// FLOW: Disposable PG verification script -> seedActiveSubscriptionFixture() -> idempotent INSERT ON CONFLICT DO NOTHING.

import type { EntityManager } from 'typeorm';

export interface ActiveSubSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly planId: string;
  readonly autoRenew?: boolean;
  readonly amountMinor?: number;
}

/** Inserts a deterministic ACTIVE SaaS subscription row idempotently. */
export async function seedActiveSubscriptionFixture(
  manager: EntityManager,
  input: ActiveSubSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "platform_saas_subscriptions" (
       "id", "gym_id", "plan_id", "status", "auto_renew", "starts_at", "expires_at", "amount_minor"
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, 'ACTIVE'::"plat_saas_sub_status_enum", $4, now(), now() + interval '15 days', $5
     ) ON CONFLICT ("id") DO NOTHING`,
    [input.id, input.gymId, input.planId, input.autoRenew ?? true, input.amountMinor ?? 499900],
  );
}
