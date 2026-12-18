// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminSubscriptions Invoices feature with tenant isolation.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior

import type { AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/types/AdminBillingSubscriptionInvoicesTypes';

export const ADMIN_SUBSCRIPTIONS_QUERY_KEYS = {
  all: ['admin_subscriptions'] as const,
  lists: () => [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: unknown, scope?: AdminSubscriptionsQueryTenantScope) =>
    scope === undefined && filters === undefined
      ? ADMIN_SUBSCRIPTIONS_QUERY_KEYS.lists()
      : scope === undefined
        ? ([...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.lists(), filters] as const)
        : ([...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.lists(), scope, filters] as const),
  details: () => [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.details(), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, ...segments] as const,
};
