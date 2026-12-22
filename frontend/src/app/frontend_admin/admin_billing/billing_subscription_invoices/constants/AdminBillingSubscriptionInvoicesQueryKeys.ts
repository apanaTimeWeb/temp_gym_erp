// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminSubscriptions Invoices feature with tenant isolation.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior

import type { AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/types/AdminBillingSubscriptionInvoicesTypes';

function normalizeInvoicesScope(scope?: AdminSubscriptionsQueryTenantScope): { tenantId: string; userId: string } {
  return {
    tenantId: scope?.tenantId ?? 'anonymous',
    userId: scope?.userId ?? 'anonymous',
  };
}

export const ADMIN_SUBSCRIPTIONS_QUERY_KEYS = {
  all: ['admin_subscriptions'] as const,
  lists: (scope?: AdminSubscriptionsQueryTenantScope) =>
    scope === undefined
      ? ([...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, 'list'] as const)
      : ([...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, 'list', normalizeInvoicesScope(scope)] as const),
  list: (filters?: unknown, scope?: AdminSubscriptionsQueryTenantScope) =>
    scope === undefined && filters === undefined
      ? ADMIN_SUBSCRIPTIONS_QUERY_KEYS.lists()
      : scope === undefined
        ? ([...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.lists(), filters] as const)
        : ([...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.lists(scope), filters] as const),
  details: (scope?: AdminSubscriptionsQueryTenantScope) =>
    scope === undefined
      ? ([...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, 'detail'] as const)
      : ([...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, 'detail', normalizeInvoicesScope(scope)] as const),
  detail: (id: string, scope?: AdminSubscriptionsQueryTenantScope) => [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.details(scope), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, ...segments] as const,
};
