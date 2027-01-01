// RESPONSIBILITY: Deterministic seed blueprint for billing-coupons-management disposable DB tests (Rule 113).
// FLOW: Local PG verifier -> COUPONS_SEED_ITEMS -> never imported in production.

/** Sample coupon test blueprint used only inside isolated test databases. */
export interface CouponSeedDescriptor {
  readonly code: string;
  readonly dbType: 'FLAT' | 'PERCENT';
  readonly dbStatus: 'ACTIVE' | 'DISABLED' | 'EXPIRED';
}

/** Deterministic non-PII coupon scenarios covering enum & status derivation paths. */
export const COUPONS_SEED_ITEMS: readonly CouponSeedDescriptor[] = [
  { code: 'SAVE20', dbType: 'PERCENT', dbStatus: 'ACTIVE' },
  { code: 'FLAT500', dbType: 'FLAT', dbStatus: 'DISABLED' },
  { code: 'FULL10', dbType: 'FLAT', dbStatus: 'ACTIVE' },
];
