/**
 * @description Central query-key registry for the owning feature.
 * @dependencies None.
 * @edge-case Query keys are the sole TanStack Query cache identity source for this feature.
 */

export interface SuperadminBillingCouponsScope {
  tenantId?: string | null;
  userId?: string | null;
}

const resolveScopeKey = (scope?: SuperadminBillingCouponsScope) => ({
  tenantId: scope?.tenantId ?? 'global',
  userId: scope?.userId ?? 'anonymous',
});

export const SUPERADMIN_BILLING_COUPONS_QUERY_KEYS = {
  all: ['superadmin_coupons'] as const,
  scoped: (scope?: SuperadminBillingCouponsScope) =>
    ['superadmin_coupons', resolveScopeKey(scope)] as const,
  list: (params: unknown) => ['superadmin_coupons', 'list', params] as const,
  scopedList: (scope: SuperadminBillingCouponsScope | undefined, params: unknown) =>
    ['superadmin_coupons', resolveScopeKey(scope), 'list', params] as const,
  redemptions: (id: string | null) => ['superadmin_coupons', 'redemptions', id] as const,
  scopedRedemptions: (scope: SuperadminBillingCouponsScope | undefined, id: string | null) =>
    ['superadmin_coupons', resolveScopeKey(scope), 'redemptions', id] as const,
} as const;
