"use client";
// RESPONSIBILITY: Strict 1:1 query hook for billing_subscription_invoices (FCR-100 — invoices only).
// DATA FLOW: AdminSubscriptionsApi.fetchInvoices -> TanStack Query -> invoices UI.

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/constants/AdminBillingSubscriptionInvoicesQueryKeys';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/api/admin_billing_subscription_invoices_api';
import { ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/constants/AdminBillingSubscriptionInvoicesConstants';
import type { AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/types/AdminBillingSubscriptionInvoicesTypes';

export function useAdminSubscriptionsQueries(currentInvoicePage: number) {
  const { user } = usePermissions();
  const tenantScope: AdminSubscriptionsQueryTenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.id, user?.tenantId],
  );
  const normalizedScopeKey = `${tenantScope.tenantId ?? 'anonymous'}::${tenantScope.userId ?? 'anonymous'}`;
  const invoicesQuery = useQuery({
    queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('invoices', tenantScope, { page: currentInvoicePage, limit: ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE }),
    queryFn: () => AdminSubscriptionsApi.fetchInvoices({ page: currentInvoicePage, limit: ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE }),
    placeholderData: (previousData, previousQuery) => {
      const prevScope = previousQuery?.queryKey?.[2] as { tenantId?: string; userId?: string } | undefined;
      return `${prevScope?.tenantId ?? 'anonymous'}::${prevScope?.userId ?? 'anonymous'}` === normalizedScopeKey ? previousData : undefined;
    },
    staleTime: 1000 * 60 * 5,
  });
  const invoices = invoicesQuery.data?.data ?? [];
  const invoiceTotal = invoicesQuery.data?.meta?.total ?? invoices.length;
  const invoiceTotalPages = invoicesQuery.data?.meta?.totalPages ?? Math.max(1, Math.ceil(invoiceTotal / ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE));
  return {
    invoices,
    invoiceTotal,
    invoiceTotalPages,
    invoicesStatus: invoicesQuery.status,
    invoicesError: invoicesQuery.error,
    retryInvoices: invoicesQuery.refetch,
    status: invoicesQuery.status,
    isPending: invoicesQuery.isPending,
  };
}
