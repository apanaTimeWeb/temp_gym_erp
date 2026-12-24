// RESPONSIBILITY: Repeat-safe disposable MASTER_DB seed helper for platform_saas_plans verification.
// FLOW: Disposable PG verification script -> seedSaasPlanFixture() -> idempotent INSERT ON CONFLICT DO NOTHING.

import type { EntityManager } from 'typeorm';

export interface SaasPlanSeedInput {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly priceMinor: string;
  readonly annualPriceMinor: string;
  readonly branchLimit: number;
  readonly memberLimit: number;
  readonly maxStaff: number;
  readonly features?: string[];
  readonly isPublic?: boolean;
  readonly isActive?: boolean;
}

/** Inserts a deterministic SaaS plan row idempotently (safe to call twice). */
export async function seedSaasPlanFixture(
  manager: EntityManager,
  input: SaasPlanSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "platform_saas_plans" (
       "id", "code", "name", "price_minor", "price_annual_minor", "setup_fee_minor",
       "currency", "billing_cycle", "branch_limit", "member_limit", "max_staff",
       "db_limit_gb", "binary_limit_gb", "features_json", "is_public", "is_active"
     ) VALUES (
       $1::uuid, $2, $3, $4::bigint, $5::bigint, 0,
       'INR', 'MONTHLY'::"plat_saas_plan_cycle_enum", $6, $7, $8,
       20, 30, $9::jsonb, $10, $11
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.code,
      input.name,
      input.priceMinor,
      input.annualPriceMinor,
      input.branchLimit,
      input.memberLimit,
      input.maxStaff,
      JSON.stringify(input.features ?? ['Core ERP']),
      input.isPublic ?? true,
      input.isActive ?? true,
    ],
  );
}
