// RESPONSIBILITY: Repeat-safe TENANT_DB seed helper for finance-plan-revenue-analytics PG verification (Rule 97).
// FLOW: PG verify script -> seedPlanRevenuePlanFixture() -> idempotent UPSERT.

import type { EntityManager } from 'typeorm';

export interface PlanRevenueSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly code: string;
  readonly name: string;
  readonly tier: 'BRONZE' | 'SILVER' | 'GOLD';
  readonly priceMinor: number;
}

/** Upserts a membership plan row safely across repeated PG verification runs. */
export async function seedPlanRevenuePlanFixture(
  manager: EntityManager,
  input: PlanRevenueSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "membership_plans" ("id", "gym_id", "code", "name", "duration_days", "price_minor", "currency", "tier")
     VALUES ($1::uuid, $2::uuid, $3, $4, 30, $5, 'INR', $6::"mem_plans_tier_enum")
     ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "tier" = EXCLUDED."tier", "updated_at" = now()`,
    [input.id, input.gymId, input.code, input.name, input.priceMinor, input.tier],
  );
}
