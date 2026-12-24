// RESPONSIBILITY: Transactional, idempotent disposable-DB seed helper for billing-coupons-management (zero prod execution).
// FLOW: Disposable PG runner -> seedCouponFixture() -> repeat-safe synthetic record scoped to test gymId.

import type { EntityManager } from 'typeorm';

export interface CouponSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId?: string | null;
  readonly code: string;
  readonly description: string;
  readonly discountType: 'FLAT' | 'PERCENT';
  readonly discountValueMinor: number;
  readonly discountPercent: number;
  readonly minOrderAmountMinor?: number;
  readonly maxDiscountMinor?: number;
  readonly currency: string;
  readonly assignedBranchIds?: readonly string[];
  readonly validFromDate: string;
  readonly validUntilDate: string;
  readonly maxUses: number | null;
  readonly usedCount?: number;
  readonly status?: 'ACTIVE' | 'EXPIRED' | 'DISABLED';
}

/** Inserts one coupon idempotently for disposable PostgreSQL verification. */
export async function seedCouponFixture(
  manager: EntityManager,
  input: CouponSeedInput,
): Promise<void> {
  const branches = input.assignedBranchIds ?? ['all'];
  await manager.query(
    `INSERT INTO "coupons" (
       "id", "gym_id", "branch_id", "code", "description", "discount_type",
       "discount_value_minor", "discount_percent", "min_order_amount_minor",
       "max_discount_minor", "currency", "assigned_branch_ids",
       "valid_from_date", "valid_until_date", "max_uses", "used_count", "status"
     )
     VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4, $5, $6::"coupons_discount_type_enum",
       $7, $8, $9, $10, $11, $12::jsonb, $13::date, $14::date, $15, $16, $17::"coupons_status_enum"
     )
     ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.branchId ?? null,
      input.code,
      input.description,
      input.discountType,
      input.discountValueMinor,
      input.discountPercent,
      input.minOrderAmountMinor ?? 0,
      input.maxDiscountMinor ?? 0,
      input.currency,
      JSON.stringify(branches),
      input.validFromDate,
      input.validUntilDate,
      input.maxUses,
      input.usedCount ?? 0,
      input.status ?? 'ACTIVE',
    ],
  );
}
