"use client";
// RESPONSIBILITY: Owns feature-local query orchestration for subscriptions_overview with tenant-scoped cache keys.
// DATA FLOW: module-owned API contracts -> TanStack Query -> subscriptions view/mutation orchestration.

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/constants/AdminBillingSubscriptionsOverviewQueryKeys';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api';
import { ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/constants/AdminBillingSubscriptionsOverviewConstants';
import { useAdminSubscriptionsStore } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/state/useAdminBillingSubscriptionsOverviewStore';
import type { AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/types/AdminBillingSubscriptionsOverviewTypes';

const ADMIN_SUBSCRIPTIONS_LEAF_SCOPE: 'invoices' | 'plans' | 'payment_methods' | 'overview' = 'overview';

function isSameTenantScope(
  previousKey: readonly unknown[] | undefined,
  currentScope: AdminSubscriptionsQueryTenantScope,
): boolean {
  const prevScope = previousKey?.[2];
  if (!prevScope || typeof prevScope !== 'object') return false;
  const candidate = prevScope as AdminSubscriptionsQueryTenantScope;
  return candidate.tenantId === currentScope.tenantId && candidate.userId === currentScope.userId;
}

export function useAdminSubscriptionsQueries() {
  const { user } = usePermissions();
  const tenantScope: AdminSubscriptionsQueryTenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.id, user?.tenantId],
  );
  const { currentInvoicePage } = useAdminSubscriptionsStore();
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
  const invoicesQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('invoices', tenantScope, { page: currentInvoicePage, limit: ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE }),
    queryFn: () => AdminSubscriptionsApi.fetchInvoices({ page: currentInvoicePage, limit: ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE }),
    enabled: ADMIN_SUBSCRIPTIONS_LEAF_SCOPE === 'invoices',
    placeholderData: (previousData, previousQuery) =>
      isSameTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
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
