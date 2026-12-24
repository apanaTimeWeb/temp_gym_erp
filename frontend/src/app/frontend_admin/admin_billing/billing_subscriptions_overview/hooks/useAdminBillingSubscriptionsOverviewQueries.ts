"use client";
// RESPONSIBILITY: Strict 1:1 query hook for billing_subscriptions_overview (FCR-108 — subscription & KPIs only).
// DATA FLOW: AdminSubscriptionsApi -> TanStack Query -> overview & KPI cards UI.

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/constants/AdminBillingSubscriptionsOverviewQueryKeys';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api';
import type { AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/types/AdminBillingSubscriptionsOverviewTypes';

export function useAdminSubscriptionsQueries() {
  const { user } = usePermissions();
  const tenantScope: AdminSubscriptionsQueryTenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.id, user?.tenantId],
  );
  const subscriptionQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('subscription', tenantScope),
    queryFn: () => AdminSubscriptionsApi.fetchSubscription().then((response) => response.data),
    staleTime: 1000 * 60 * 5,
  });
  const kpisQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('kpis', tenantScope),
    queryFn: () => AdminSubscriptionsApi.fetchKPIs().then((response) => response.data),
    staleTime: 1000 * 60 * 5,
  });
  return {
    subscription: subscriptionQuery.data,
    kpis: kpisQuery.data,
    subscriptionStatus: subscriptionQuery.status,
    subscriptionError: subscriptionQuery.error,
    retrySubscription: subscriptionQuery.refetch,
    kpisStatus: kpisQuery.status,
    kpisError: kpisQuery.error,
    retryKpis: kpisQuery.refetch,
    status: subscriptionQuery.status,
    isPending: subscriptionQuery.isPending,
  };
}
