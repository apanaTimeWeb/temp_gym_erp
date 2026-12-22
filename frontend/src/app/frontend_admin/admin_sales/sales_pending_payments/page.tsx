"use client";
// Route entry for the independently navigable Sales Pending payments capability.
import { useTranslations } from 'next-intl';
import { Search } from 'lucide-react';
import AdminSalesAnalyticsPendingPayments from '@/app/frontend_admin/admin_sales/sales_pending_payments/components/pending_payments/AdminSalesPendingPaymentsPendingPayments';
import { AdminSalesAnalyticsDateFilterDropdown } from '@/app/frontend_admin/admin_sales/sales_pending_payments/components/date_filter/AdminSalesPendingPaymentsDateFilterDropdown';
import { AdminSalesPendingPaymentsSectionErrorBoundary } from '@/app/frontend_admin/admin_sales/sales_pending_payments/components/shell/AdminSalesPendingPaymentsSectionErrorBoundary';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_pending_payments/hooks/useAdminSalesPendingPaymentsLogic';
import { useAdminSalesToolbarSearch } from '@/app/frontend_admin/admin_sales/sales_pending_payments/hooks/useAdminSalesPendingPaymentsToolbarSearch';

export default function AdminSalesPendingpaymentsPage() {
  const t = useTranslations();
  const { search, setSearch, isCustomRangeBlocked } = useAdminSalesLogic();
  const { localSearch, setLocalSearch } = useAdminSalesToolbarSearch(search, setSearch);
  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-danger via-warning to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('sales.AdminSalesTabs.pendingPayments')}</h1>
      </div>
      <AdminSalesPendingPaymentsSectionErrorBoundary sectionName="filters">
        <section className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border bg-card p-4" aria-label={t('sales.admin_sales_pending_payments.accessibility.filters')}>
          <AdminSalesAnalyticsDateFilterDropdown />
          <div className="flex flex-wrap gap-2 items-center w-full sm:w-auto">
            <label htmlFor="admin-sales-capability-search" className="sr-only">{t('sales.admin_sales_toolbar.searchMembers')}</label>
            <div className="relative w-full sm:w-auto">
              <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center">
                <Search size={18} strokeWidth={2} aria-hidden="true" className="text-secondary" />
              </span>
              <input
                id="admin-sales-capability-search"
                type="search"
                value={localSearch}
                onChange={(event) => setLocalSearch(event.target.value)}
                placeholder={t('sales.admin_sales_toolbar.text_6d7a30a931')}
                className="w-full sm:w-64 min-h-11 rounded-lg border border-border bg-input ps-9 pe-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              />
            </div>
          </div>
        </section>
      </AdminSalesPendingPaymentsSectionErrorBoundary>
      {isCustomRangeBlocked ? (
        <p role="alert" className="rounded-lg border border-border bg-warning-bg p-4 text-warning-text">{t('sales.admin_sales_date_filter.customRangeBlocked')}</p>
      ) : (
        <AdminSalesPendingPaymentsSectionErrorBoundary sectionName="pending_payments">
          <section aria-label={t('sales.admin_sales_pending_payments.accessibility.data')}>
            <AdminSalesAnalyticsPendingPayments />
          </section>
        </AdminSalesPendingPaymentsSectionErrorBoundary>
      )}
    </main>
  );
}
