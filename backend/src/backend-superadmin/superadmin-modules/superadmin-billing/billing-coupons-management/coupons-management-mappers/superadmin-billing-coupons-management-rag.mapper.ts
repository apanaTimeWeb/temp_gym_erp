// RESPONSIBILITY: Projects coupon list rows into compact PII-free RAG markdown (Rules 35 & 117).
// FLOW: QueryController (?format=rag) -> mapCouponsToRag() -> text/markdown.

import type { CouponWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-types/superadmin-billing-coupons-management.types';

/** Projects coupons into token-efficient RAG markdown (zero PII). */
export function mapCouponsToRag(items: readonly CouponWireItem[]): string {
  if (items.length === 0) {
    return '# SaaS Billing Coupons\nNo coupons match the selected filters.';
  }
  const rows = items.map(
    (c) =>
      `- ${c.code} | ${c.discountType}=${c.discountValue}${c.discountType === 'PERCENTAGE' ? '%' : ` ${c.currency}`} | uses=${c.currentUses}/${c.maxUses} | status=${c.status} | expires=${c.expiryDate}`,
  );
  return ['# SaaS Billing Coupons', ...rows].join('\n');
}
