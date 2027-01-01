// RESPONSIBILITY: Pure framework-free domain models and DB<->FE enum/date helpers for coupons (Rule 89).
// FLOW: Mapper/Orchestrator -> pure domain conversions (zero ORM/Express imports).

import type {
  CouponWireDiscountType,
  CouponWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-constants/superadmin-billing-coupons-management.constants';

/** Pure coupon domain snapshot. */
export interface CouponDomainModel {
  readonly id: string;
  readonly code: string;
  readonly discountType: CouponWireDiscountType;
  readonly discountValue: number;
  readonly maxUses: number;
  readonly currentUses: number;
  readonly status: CouponWireStatus;
  readonly expiryDate: string;
  readonly isDeleted: boolean;
  readonly currency: string;
}

/** Maps DB discount enum to FE literal. */
export function toWireDiscountType(dbType: 'FLAT' | 'PERCENT'): CouponWireDiscountType {
  return dbType === 'PERCENT' ? 'PERCENTAGE' : 'EXACT';
}

/** Maps FE discount literal to DB enum. */
export function toDbDiscountType(wireType: CouponWireDiscountType): 'FLAT' | 'PERCENT' {
  return wireType === 'PERCENTAGE' ? 'PERCENT' : 'FLAT';
}

/** Derives honest FE coupon status accounting for depletion and UTC expiry. */
export function deriveWireCouponStatus(
  dbStatus: 'ACTIVE' | 'EXPIRED' | 'DISABLED',
  usedCount: number,
  maxUses: number | null,
  validUntil: Date,
  now = new Date(),
): CouponWireStatus {
  if (dbStatus === 'DISABLED') return 'INACTIVE';
  if (dbStatus === 'EXPIRED' || validUntil < now) return 'EXPIRED';
  if (maxUses !== null && usedCount >= maxUses) return 'DEPLETED';
  return 'ACTIVE';
}

/** Validates real UTC calendar date YYYY-MM-DD (rejects Feb 31 etc.). */
export function isRealIsoCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, y, m, d] = match;
  const parsed = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  return (
    parsed.getUTCFullYear() === Number(y) &&
    parsed.getUTCMonth() + 1 === Number(m) &&
    parsed.getUTCDate() === Number(d)
  );
}
