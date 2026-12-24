// RESPONSIBILITY: Repeat-safe TENANT_DB seed helper for finance-revenue-report PG verification (Rule 97).
// FLOW: PG verify script -> seedRevenueReportBranchFixture() -> idempotent UPSERT.

import type { EntityManager } from 'typeorm';

export interface RevenueReportBranchSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly code: string;
  readonly name: string;
  readonly city: string;
}

/** Upserts a branch row safely across repeated PG verification runs. */
export async function seedRevenueReportBranchFixture(
  manager: EntityManager,
  input: RevenueReportBranchSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "branches" ("id", "gym_id", "code", "name", "city")
     VALUES ($1::uuid, $2::uuid, $3, $4, $5)
     ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "city" = EXCLUDED."city", "updated_at" = now()`,
    [input.id, input.gymId, input.code, input.name, input.city],
  );
}
