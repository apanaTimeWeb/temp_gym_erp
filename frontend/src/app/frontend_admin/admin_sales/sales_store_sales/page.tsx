"use client";
// Route entry for the independently navigable Sales Store sales capability.
import { useTranslations } from 'next-intl';
import { Search } from 'lucide-react';
import AdminSalesAnalyticsStoreSales from '@/app/frontend_admin/admin_sales/sales_store_sales/components/store_sales/AdminSalesStoreSalesStoreSales';
import { AdminSalesAnalyticsDateFilterDropdown } from '@/app/frontend_admin/admin_sales/sales_store_sales/components/date_filter/AdminSalesStoreSalesDateFilterDropdown';
import { AdminSalesStoreSalesSectionErrorBoundary } from '@/app/frontend_admin/admin_sales/sales_store_sales/components/shell/AdminSalesStoreSalesSectionErrorBoundary';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_store_sales/hooks/useAdminSalesStoreSalesLogic';
import { useAdminSalesToolbarSearch } from '@/app/frontend_admin/admin_sales/sales_store_sales/hooks/useAdminSalesStoreSalesToolbarSearch';

export default function AdminSalesStoresalesPage() {
  const t = useTranslations();
  const { search, setSearch, isCustomRangeBlocked } = useAdminSalesLogic();
  const { localSearch, setLocalSearch } = useAdminSalesToolbarSearch(search, setSearch);
  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-warning via-success to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('sales.AdminSalesTabs.storeSales')}</h1>
      </div>
      <AdminSalesStoreSalesSectionErrorBoundary sectionName="filters">
        <section className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border bg-card p-4" aria-label={t('sales.admin_sales_store_sales.accessibility.filters')}>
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
      </AdminSalesStoreSalesSectionErrorBoundary>
      {isCustomRangeBlocked ? (
        <p role="alert" className="rounded-lg border border-border bg-warning-bg p-4 text-warning-text">{t('sales.admin_sales_date_filter.customRangeBlocked')}</p>
      ) : (
        <AdminSalesStoreSalesSectionErrorBoundary sectionName="store_sales">
          <section aria-label={t('sales.admin_sales_store_sales.accessibility.data')}>
            <AdminSalesAnalyticsStoreSales />
          </section>
        </AdminSalesStoreSalesSectionErrorBoundary>
      )}
    </main>
  );
}
