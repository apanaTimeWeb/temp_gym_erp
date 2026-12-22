"use client";
// RESPONSIBILITY: Owns feature-local query orchestration for billing_subscription_invoices with tenant-scoped cache keys.
// DATA FLOW: module-owned API contracts -> TanStack Query -> subscriptions view/mutation orchestration.

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/constants/AdminBillingSubscriptionInvoicesQueryKeys';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/api/admin_billing_subscription_invoices_api';
import { ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/constants/AdminBillingSubscriptionInvoicesConstants';
import type { AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/types/AdminBillingSubscriptionInvoicesTypes';

const ADMIN_SUBSCRIPTIONS_LEAF_SCOPE: 'invoices' | 'plans' | 'payment_methods' | 'overview' = 'invoices';

export function useAdminSubscriptionsQueries(currentInvoicePage: number) {
  const { user } = usePermissions();
  const tenantScope: AdminSubscriptionsQueryTenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.id, user?.tenantId],
  );
  const subscriptionQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('subscription', tenantScope),
    queryFn: () => AdminSubscriptionsApi.fetchSubscription().then((response) => response.data),
    enabled: ['overview', 'plans'].includes(ADMIN_SUBSCRIPTIONS_LEAF_SCOPE),
    staleTime: 1000 * 60 * 5,
  });
  const plansQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('plans', tenantScope),
    queryFn: () => AdminSubscriptionsApi.fetchPlans().then((response) => response.data ?? []),
    enabled: ADMIN_SUBSCRIPTIONS_LEAF_SCOPE === 'plans',
    staleTime: 1000 * 60 * 10,
  });
  const normalizedScopeKey = `${tenantScope.tenantId ?? 'anonymous'}::${tenantScope.userId ?? 'anonymous'}`;
  const invoicesQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('invoices', tenantScope, { page: currentInvoicePage, limit: ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE }),
    queryFn: () => AdminSubscriptionsApi.fetchInvoices({ page: currentInvoicePage, limit: ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE }),
    enabled: ADMIN_SUBSCRIPTIONS_LEAF_SCOPE === 'invoices',
    placeholderData: (previousData, previousQuery) => {
      const prevScope = previousQuery?.queryKey?.[2] as { tenantId?: string; userId?: string } | undefined;
      return `${prevScope?.tenantId ?? 'anonymous'}::${prevScope?.userId ?? 'anonymous'}` === normalizedScopeKey ? previousData : undefined;
    },
    staleTime: 1000 * 60 * 5,
  });
  const paymentMethodsQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('payment-methods', tenantScope),
    queryFn: () => AdminSubscriptionsApi.fetchPaymentMethods().then((response) => response.data ?? []),
    enabled: ADMIN_SUBSCRIPTIONS_LEAF_SCOPE === 'payment_methods',
    staleTime: 1000 * 60 * 5,
  });
  const kpisQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('kpis', tenantScope),
    queryFn: () => AdminSubscriptionsApi.fetchKPIs().then((response) => response.data),
    enabled: ADMIN_SUBSCRIPTIONS_LEAF_SCOPE === 'overview',
    staleTime: 1000 * 60 * 5,
  });
  const activeQuery = ADMIN_SUBSCRIPTIONS_LEAF_SCOPE === 'overview' || ADMIN_SUBSCRIPTIONS_LEAF_SCOPE === 'plans'
    ? subscriptionQuery
    : ADMIN_SUBSCRIPTIONS_LEAF_SCOPE === 'invoices'
      ? invoicesQuery
      : paymentMethodsQuery;
  const invoices = invoicesQuery.data?.data ?? [];
  const invoiceTotal = invoicesQuery.data?.meta?.total ?? invoices.length;
  const invoiceTotalPages = invoicesQuery.data?.meta?.totalPages ?? Math.max(1, Math.ceil(invoiceTotal / ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE));
  return {
    subscription: subscriptionQuery.data,
    plans: plansQuery.data ?? [],
    invoices,
    invoiceTotal,
    invoiceTotalPages,
    paymentMethods: paymentMethodsQuery.data ?? [],
    kpis: kpisQuery.data,
    subscriptionStatus: subscriptionQuery.status,
    subscriptionError: activeQuery.error,
    retrySubscription: activeQuery.refetch,
    plansStatus: plansQuery.status,
    plansError: plansQuery.error,
    retryPlans: plansQuery.refetch,
    invoicesStatus: invoicesQuery.status,
    invoicesError: invoicesQuery.error,
    retryInvoices: invoicesQuery.refetch,
    paymentMethodsStatus: paymentMethodsQuery.status,
    paymentMethodsError: paymentMethodsQuery.error,
    retryPaymentMethods: paymentMethodsQuery.refetch,
    kpisStatus: kpisQuery.status,
    kpisError: kpisQuery.error,
    retryKpis: kpisQuery.refetch,
    status: activeQuery.status,
    isPending: activeQuery.isPending,
  };
}
