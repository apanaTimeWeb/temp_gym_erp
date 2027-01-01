"use client";
// Route entry for the independently navigable Sales Overview capability.
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Download, Search } from 'lucide-react';
import { downloadAdminSalesOverviewCsv } from '@/app/frontend_admin/admin_sales/sales_overview/utils/AdminSalesOverviewDownloadCsv';
import { AdminSalesOverviewCreateExportCsv } from '@/app/frontend_admin/admin_sales/sales_overview/utils/AdminSalesOverviewCreateExportCsv';
import AdminSalesAnalyticsOverview from '@/app/frontend_admin/admin_sales/sales_overview/components/overview/AdminSalesOverviewOverview';
import { AdminSalesAnalyticsDateFilterDropdown } from '@/app/frontend_admin/admin_sales/sales_overview/components/date_filter/AdminSalesOverviewDateFilterDropdown';
import { AdminSalesOverviewSectionErrorBoundary } from '@/app/frontend_admin/admin_sales/sales_overview/components/shell/AdminSalesOverviewSectionErrorBoundary';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_overview/hooks/useAdminSalesOverviewLogic';
import { useAdminSalesToolbarSearch } from '@/app/frontend_admin/admin_sales/sales_overview/hooks/useAdminSalesOverviewToolbarSearch';

export default function AdminSalesOverviewPage() {
  const t = useTranslations();
  const [exportFailed, setExportFailed] = useState(false);
  const { search, setSearch, overviewData, overviewStatus, isCustomRangeBlocked } = useAdminSalesLogic();
  const canExport = !isCustomRangeBlocked && overviewStatus === 'success' && overviewData.length > 0;
  const { localSearch, setLocalSearch } = useAdminSalesToolbarSearch(search, setSearch);
  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('sales.AdminSalesTabs.overview')}</h1>
      </div>
      <AdminSalesOverviewSectionErrorBoundary sectionName="filters">
        <section className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border bg-card p-4" aria-label={t('sales.admin_sales_overview.accessibility.filters')}>
          <AdminSalesAnalyticsDateFilterDropdown />
          <div className="flex flex-wrap gap-2 items-center w-full sm:w-auto">
            <label htmlFor="admin-sales-capability-search" className="sr-only">{t('sales.admin_sales_toolbar.searchMembers')}</label>
            <div className="relative w-full sm:w-auto">
              <span className="absolute inset-y-0 start-3 flex items-center pointer-events-none">
                <Search size={18} strokeWidth={2} aria-hidden="true" className="text-secondary" />
              </span>
              <input
                id="admin-sales-capability-search"
                type="search"
                value={localSearch}
                onChange={(event) => setLocalSearch(event.target.value)}
                placeholder={t('sales.admin_sales_toolbar.text_6d7a30a931')}
                className="w-full sm:w-64 min-h-11 rounded-lg border border-border bg-input ps-10 pe-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              />
            </div>
            <button
              type="button"
              disabled={!canExport}
              aria-disabled={!canExport}
              onClick={() => {
                if (!canExport) return;
                try {
                  const header = t('sales.admin_sales_toolbar.remaining_csvHeader');
                  const csv = AdminSalesOverviewCreateExportCsv(header, overviewData);
                  downloadAdminSalesOverviewCsv(csv);
                  setExportFailed(false);
                } catch {
                  setExportFailed(true);
                }
              }}
              className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-secondary hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
              data-testid="admin-sales-overview-export"
            >
              <Download size={18} strokeWidth={2} aria-hidden="true" />
              {t('sales.admin_sales_toolbar.text_f3e4fadb9e')}
            </button>
          </div>
        </section>
      </AdminSalesOverviewSectionErrorBoundary>
      {exportFailed && <p role="alert" className="text-sm text-danger-text">{t('sales.admin_sales_toolbar.exportFailed')}</p>}
      {isCustomRangeBlocked ? (
        <p role="alert" className="rounded-lg border border-border bg-warning-bg p-4 text-warning-text">
          {t('sales.admin_sales_date_filter.customRangeBlocked')}
        </p>
      ) : (
        <AdminSalesOverviewSectionErrorBoundary sectionName="overview">
          <section aria-label={t('sales.admin_sales_overview.accessibility.data')}>
            <AdminSalesAnalyticsOverview />
          </section>
        </AdminSalesOverviewSectionErrorBoundary>
      )}
    </main>
  );
}
