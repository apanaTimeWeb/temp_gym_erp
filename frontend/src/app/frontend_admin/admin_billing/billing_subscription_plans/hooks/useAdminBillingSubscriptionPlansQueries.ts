"use client";
// RESPONSIBILITY: Strict 1:1 query hook for billing_subscription_plans (FCR-104 — plans only).
// DATA FLOW: AdminSubscriptionsApi.fetchPlans -> TanStack Query -> plan cards UI.

import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SUBSCRIPTIONS_QUERY_KEYS, type AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/constants/AdminBillingSubscriptionPlansQueryKeys';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/api/admin_billing_subscription_plans_api';

export function useAdminSubscriptionsQueries() {
  const { user } = usePermissions();
  const tenantScope: AdminSubscriptionsQueryTenantScope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const normalizedScopeKey = `${tenantScope.tenantId ?? 'null'}::${tenantScope.userId ?? 'null'}`;
  const isSameScope = <T,>(previousData: T, previousQuery?: { queryKey: readonly unknown[] }) => {
    const prevScope = previousQuery?.queryKey?.[1] as { tenantId?: string | null; userId?: string | null } | undefined;
    return `${prevScope?.tenantId ?? 'null'}::${prevScope?.userId ?? 'null'}` === normalizedScopeKey ? previousData : undefined;
  };
  const plansQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.scopedKey(tenantScope, 'plans'),
    queryFn: () => AdminSubscriptionsApi.fetchPlans().then((response) => response.data ?? []),
    placeholderData: isSameScope,
    staleTime: 1000 * 60 * 10,
  });
  return {
    plans: plansQuery.data ?? [],
    plansStatus: plansQuery.status,
    plansError: plansQuery.error,
    retryPlans: plansQuery.refetch,
    status: plansQuery.status,
    isPending: plansQuery.isPending,
  };
}
