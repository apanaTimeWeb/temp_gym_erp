// RESPONSIBILITY: Autonomous RAG markdown formatters for coupons GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local rag mapper -> text/markdown.

import type {
  CouponBranchRefWire,
  CouponsKpiWire,
  CouponWire,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';

/** Projects paginated coupon list into compact markdown bullets. */
export function mapCouponsListToRag(coupons: CouponWire[]): string {
  if (coupons.length === 0) return '# Coupons\n\nNo matching coupons found.';
  const lines = coupons.map(
    (c) =>
      `- **${c.code}** (${c.type}: ${c.value}${c.type === 'PERCENT' ? '%' : ` ${c.currency} minor`}) | Status: ${c.status} | Usage: ${c.usedCount}/${c.usageLimit ?? '∞'} | Valid: ${c.validFrom}..${c.validUntil} | Branches: ${c.assignedGymNames.join(', ') || 'None'}`,
  );
  return ['# Coupons', '', ...lines].join('\n');
}

/** Projects real redemption-backed coupon KPIs into compact markdown. */
export function mapCouponsKpisToRag(kpis: CouponsKpiWire): string {
  return [
    '# Coupons KPIs',
    '',
    `- Total Coupons: ${kpis.totalCoupons}`,
    `- Active Coupons: ${kpis.activeCoupons}`,
    `- Total Redeemed: ${kpis.totalRedeemed}`,
    `- Revenue Discounted (minor units): ${kpis.revenueLostMinor} ${kpis.currency}`,
    `- Mixed Currencies Detected: ${kpis.hasMixedCurrencies ? 'Yes' : 'No'}`,
  ].join('\n');
}

/** Projects branch references into compact markdown. */
export function mapCouponBranchesToRag(branches: CouponBranchRefWire[]): string {
  if (branches.length === 0) return '# Coupon Branches\n\nNo branches found.';
  return ['# Coupon Branches', '', ...branches.map((b) => `- ${b.name} (${b.id})`)].join('\n');
}
