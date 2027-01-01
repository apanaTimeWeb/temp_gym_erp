"use client";
// RESPONSIBILITY: Strict 1:1 business logic hook for billing_subscription_invoices (FCR-100 — read-only invoices pagination).
// DATA FLOW: URL page param -> useAdminSubscriptionsQueries -> invoice table UI.

import { useCallback, useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { normalizeAdminBillingSubscriptionInvoicesUrlPage } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/utils/AdminBillingSubscriptionInvoicesUrlPage';
import { useAdminSubscriptionsQueries } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/hooks/useAdminBillingSubscriptionInvoicesQueries';
import { ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/constants/AdminBillingSubscriptionInvoicesConstants';

export function useAdminSubscriptionsLogic() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentInvoicePage = normalizeAdminBillingSubscriptionInvoicesUrlPage(searchParams.get('page'));

  const setCurrentInvoicePage = useCallback((page: number) => {
    const nextPage = normalizeAdminBillingSubscriptionInvoicesUrlPage(page);
    if (nextPage === currentInvoicePage) return;
    const params = new URLSearchParams(searchParams.toString());
    if (nextPage === 1) params.delete('page');
    else params.set('page', String(nextPage));
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [currentInvoicePage, pathname, router, searchParams]);

  const {
    invoices, invoiceTotal, invoiceTotalPages, status, isPending,
    invoicesStatus, invoicesError, retryInvoices,
  } = useAdminSubscriptionsQueries(currentInvoicePage);

  useEffect(() => {
    if (invoicesStatus === 'success' && Number.isSafeInteger(invoiceTotalPages) && invoiceTotalPages > 0 && currentInvoicePage > invoiceTotalPages) {
      setCurrentInvoicePage(invoiceTotalPages);
    }
  }, [invoicesStatus, invoiceTotalPages, currentInvoicePage, setCurrentInvoicePage]);

  return {
    invoices,
    currentInvoicePage,
    setCurrentInvoicePage,
    invoiceTotal,
    invoiceTotalPages,
    invoiceItemsPerPage: ADMIN_SUBSCRIPTIONS_INVOICES_ITEMS_PER_PAGE,
    status,
    isPending,
    invoicesStatus,
    invoicesError,
    retryInvoices,
  };
}
