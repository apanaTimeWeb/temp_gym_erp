// RESPONSIBILITY: Repeat-safe test/disposable-PG seed helper for TENANT_DB.referral_sources (Rule 100).
// FLOW: Disposable PG verifier -> seedReferralSourceFixture().

import type { EntityManager } from 'typeorm';

export interface SeedReferralSourceInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId?: string | null;
  readonly code: string;
  readonly label: string;
  readonly description?: string | null;
  readonly sortOrder?: number;
  readonly isActive?: boolean;
}

/** Inserts or keeps existing referral source catalog row idempotently by primary key `id`. */
export async function seedReferralSourceFixture(manager: EntityManager, input: SeedReferralSourceInput): Promise<string> {
  await manager.query(
    `INSERT INTO "referral_sources" (
       "id","gym_id","branch_id","code","label","description","sort_order","is_active"
     ) VALUES ($1::uuid,$2::uuid,$3::uuid,$4,$5,$6,$7::int,$8::boolean)
     ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.branchId ?? null,
      input.code,
      input.label,
      input.description ?? null,
      input.sortOrder ?? 0,
      input.isActive ?? true,
    ],
  );
  return input.id;
}
