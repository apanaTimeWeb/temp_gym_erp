// RESPONSIBILITY: Transactional, idempotent disposable-DB seed helper for billing-plans-catalog (zero prod execution).
// FLOW: Disposable PG runner -> seedPlanFixture() -> repeat-safe synthetic record scoped to test gymId.

import type { EntityManager } from 'typeorm';

export interface PlanSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly code: string;
  readonly name: string;
  readonly tier: 'BRONZE' | 'SILVER' | 'GOLD';
  readonly currency: string;
  readonly price1MonthMinor: number;
  readonly price12MonthMinor: number;
  readonly taxRateBps: number;
}

/** Inserts one membership plan idempotently for disposable PostgreSQL verification. */
export async function seedPlanFixture(
  manager: EntityManager,
  input: PlanSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "membership_plans" (
       "id", "gym_id", "code", "name", "duration_days", "price_minor", "currency",
       "is_active", "tier", "price_1_month_minor", "price_3_month_minor", "price_6_month_minor",
       "price_12_month_minor", "features", "freeze_allowed", "joining_fee_minor",
       "pt_sessions_included", "tax_rate_bps"
     )
     VALUES (
       $1::uuid, $2::uuid, $3, $4, 30, $5, $6, true, $7::"mem_plans_tier_enum",
       $5, $5 * 3, $5 * 6, $8, '["Gym access"]'::jsonb, true, 50000, 2, $9
     )
     ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.code,
      input.name,
      input.price1MonthMinor,
      input.currency,
      input.tier,
      input.price12MonthMinor,
      input.taxRateBps,
    ],
  );
}
