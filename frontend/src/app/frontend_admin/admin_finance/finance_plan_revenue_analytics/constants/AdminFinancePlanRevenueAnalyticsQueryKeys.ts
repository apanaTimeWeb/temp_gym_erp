// RESPONSIBILITY: Defines feature-local constants and query-key contracts for finance_plan_revenue_analytics; it does not contain mutable server data.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_finance/finance_plan_revenue_analytics/constants/AdminFinancePlanRevenueAnalyticsQueryKeys.ts)

export interface AdminFinancePlanRevenueQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

export const ADMIN_PLANS_REVENUE_QUERY_KEYS = {
  all: ['admin_plans_revenue'] as const,
  list: (filters?: unknown) => filters === undefined ? ['admin_plans_revenue', 'list'] as const : ['admin_plans_revenue', 'list', filters] as const,
  key: (...segments: readonly unknown[]) => ['admin_plans_revenue', ...segments] as const,
  scopedKey: (scope: AdminFinancePlanRevenueQueryTenantScope, ...segments: readonly unknown[]) =>
    ['admin_plans_revenue', { tenantId: scope.tenantId ?? 'anonymous', userId: scope.userId ?? 'anonymous' }, ...segments] as const,
};

export function isSamePlanRevenueTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminFinancePlanRevenueQueryTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 2) return false;
  const candidate = previousQueryKey[1];
  if (!candidate || typeof candidate !== 'object') return false;
  const prev = candidate as { tenantId?: unknown; userId?: unknown };
  return (
    prev.tenantId === (currentScope.tenantId ?? 'anonymous') &&
    prev.userId === (currentScope.userId ?? 'anonymous')
  );
}
