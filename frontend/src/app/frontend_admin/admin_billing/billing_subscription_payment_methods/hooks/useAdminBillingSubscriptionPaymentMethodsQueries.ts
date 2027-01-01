"use client";
// RESPONSIBILITY: Strict 1:1 query hook for billing_subscription_payment_methods (FCR-036 — payment methods only).
// DATA FLOW: AdminSubscriptionsApi.fetchPaymentMethods -> TanStack Query -> payment methods UI.

import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SUBSCRIPTIONS_QUERY_KEYS, type AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/constants/AdminBillingSubscriptionPaymentMethodsQueryKeys';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/api/admin_billing_subscription_payment_methods_api';

export function useAdminSubscriptionsQueries() {
  const { user } = usePermissions();
  const tenantScope: AdminSubscriptionsQueryTenantScope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const normalizedScopeKey = `${tenantScope.tenantId ?? 'null'}::${tenantScope.userId ?? 'null'}`;
  const isSameScope = <T,>(previousData: T, previousQuery?: { queryKey: readonly unknown[] }) => {
    const prevScope = previousQuery?.queryKey?.[1] as { tenantId?: string | null; userId?: string | null } | undefined;
    return `${prevScope?.tenantId ?? 'null'}::${prevScope?.userId ?? 'null'}` === normalizedScopeKey ? previousData : undefined;
  };
  const paymentMethodsQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.scopedKey(tenantScope, 'payment-methods'),
    queryFn: () => AdminSubscriptionsApi.fetchPaymentMethods().then((response) => response.data ?? []),
    placeholderData: isSameScope,
    staleTime: 1000 * 60 * 5,
  });
  return {
    paymentMethods: paymentMethodsQuery.data ?? [],
    paymentMethodsStatus: paymentMethodsQuery.status,
    paymentMethodsError: paymentMethodsQuery.error,
    retryPaymentMethods: paymentMethodsQuery.refetch,
    status: paymentMethodsQuery.status,
    isPending: paymentMethodsQuery.isPending,
  };
}
