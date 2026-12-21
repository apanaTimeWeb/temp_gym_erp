// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminPlans Admin feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_billing/billing_plans_catalog/constants/admin_billing_plans_catalog.query_keys.ts)

import type { AdminPlansQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/types/AdminBillingPlansCatalogTypes';

function normalizePlansScope(scope?: AdminPlansQueryTenantScope): { tenantId: string; userId: string } {
  return {
    tenantId: scope?.tenantId ?? 'anonymous',
    userId: scope?.userId ?? 'anonymous',
  };
}

/**
 * Provides one stable cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export const ADMIN_PLANS_QUERY_KEYS = {
  all: ['admin_plans'] as const,
  lists: (scope?: AdminPlansQueryTenantScope) =>
    scope === undefined
      ? ([...ADMIN_PLANS_QUERY_KEYS.all, 'list'] as const)
      : ([...ADMIN_PLANS_QUERY_KEYS.all, 'list', normalizePlansScope(scope)] as const),
  list: (filters?: unknown, scope?: AdminPlansQueryTenantScope) =>
    scope === undefined && filters === undefined
      ? ADMIN_PLANS_QUERY_KEYS.lists()
      : scope === undefined
        ? ([...ADMIN_PLANS_QUERY_KEYS.lists(), filters] as const)
        : ([...ADMIN_PLANS_QUERY_KEYS.lists(scope), filters] as const),
  details: (scope?: AdminPlansQueryTenantScope) =>
    scope === undefined
      ? ([...ADMIN_PLANS_QUERY_KEYS.all, 'detail'] as const)
      : ([...ADMIN_PLANS_QUERY_KEYS.all, 'detail', normalizePlansScope(scope)] as const),
  detail: (id: string, scope?: AdminPlansQueryTenantScope) => [...ADMIN_PLANS_QUERY_KEYS.details(scope), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_PLANS_QUERY_KEYS.all, ...segments] as const,
};
