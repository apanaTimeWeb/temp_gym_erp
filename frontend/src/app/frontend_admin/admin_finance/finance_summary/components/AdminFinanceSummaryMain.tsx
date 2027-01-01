"use client";
// RESPONSIBILITY: Client shell composing header, date filter, error alert, and error-isolated finance summary sections.
// DATA FLOW: Server route entry → Main → SectionErrorBoundary → KPIs, RevenueByMethod, RevenueSummary.

import { useTranslations } from 'next-intl';
import AdminFinanceSummarySectionErrorBoundary from '@/app/frontend_admin/admin_finance/finance_summary/components/AdminFinanceSummarySectionErrorBoundary';
import AdminFinanceOverviewRevenueSummary from '@/app/frontend_admin/admin_finance/finance_summary/components/revenue_summary/AdminFinanceSummaryRevenueSummary';
import { AdminFinanceOverviewDateFilterDropdown } from '@/app/frontend_admin/admin_finance/finance_summary/components/date_filter/AdminFinanceSummaryDateFilterDropdown';
import { useAdminFinanceLogic } from '@/app/frontend_admin/admin_finance/finance_summary/hooks/useAdminFinanceSummaryLogic';
import AdminFinanceOverviewKPIs from '@/app/frontend_admin/admin_finance/finance_summary/components/kpis/AdminFinanceSummaryKPIs';
import AdminFinanceOverviewRevenueByMethod from '@/app/frontend_admin/admin_finance/finance_summary/components/revenue_by_method/AdminFinanceSummaryRevenueByMethod';

export default function AdminFinanceSummaryMain() {
  const t = useTranslations();
  const { isError, error, loadAll } = useAdminFinanceLogic();
  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-warning to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('finance.admin_finance_tabs.summary')}</h1>
        <AdminFinanceOverviewDateFilterDropdown />
      </header>
      {isError && (
        <div role="alert" className="rounded-xl border border-border bg-danger-bg p-4 text-danger-text">
          <p>{error || t('finance.admin_finance_tabs.financeLoadError')}</p>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="mt-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-4 font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            {t('finance.admin_finance_tabs.retry')}
          </button>
        </div>
      )}
      <AdminFinanceSummarySectionErrorBoundary sectionId="kpis">
        <AdminFinanceOverviewKPIs />
      </AdminFinanceSummarySectionErrorBoundary>
      <AdminFinanceSummarySectionErrorBoundary sectionId="revenue-by-method">
        <AdminFinanceOverviewRevenueByMethod />
      </AdminFinanceSummarySectionErrorBoundary>
      <AdminFinanceSummarySectionErrorBoundary sectionId="revenue-summary">
        <section aria-label={t('finance.admin_finance_summary.accessibility.data')} className="rounded-xl border border-border bg-card p-5">
          <AdminFinanceOverviewRevenueSummary />
        </section>
      </AdminFinanceSummarySectionErrorBoundary>
    </main>
  );
}
