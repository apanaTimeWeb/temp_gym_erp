"use client";
// RESPONSIBILITY: Root client orchestrator for Plan Revenue Dashboard.
// DATA FLOW: feature data/state and user input → AdminFinancePlanRevenueAnalytics → accessible UI/events routed to owning hooks (admin_finance/finance_plan_revenue_analytics/components/main_view/AdminFinancePlanRevenueAnalytics.tsx)

import { useTranslations } from 'next-intl';
// THEME PORTABILITY CONTRACT: Depends on variables --bg-page, --bg-card, --bg-input, --border, --primary, --success, --info, --warning, --danger, --text-primary, --text-secondary, --disabled.

import { useAdminPlansRevenueLogic } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/hooks/useAdminFinancePlanRevenueAnalyticsLogic';
import AdminPlansRevenuePeriodSelector from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/period_selector/AdminFinancePlanRevenueAnalyticsPeriodSelector';
import AdminPlansRevenueKPIs from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/kpis/AdminFinancePlanRevenueAnalyticsKPIs';
import AdminPlansRevenueCharts from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/charts/AdminFinancePlanRevenueAnalyticsCharts';
import AdminPlansRevenueTable from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/table/AdminFinancePlanRevenueAnalyticsTable';
import { AdminFinancePlanRevenueAnalyticsSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/shell/AdminFinancePlanRevenueAnalyticsSectionErrorBoundary';
import { IndianRupee, Search } from 'lucide-react';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/AdminFinancePlanRevenueAnalyticsTableSkeleton';

/**
 * AdminFinancePlanRevenueAnalytics renders the admin plans revenue main UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminFinancePlanRevenueAnalytics: Root client orchestrator for Plan Revenue Dashboard.
 * @dependencies Consumes useAdminPlansRevenueLogic, AdminPlansRevenuePeriodSelector, AdminPlansRevenueKPIs, AdminPlansRevenueCharts, AdminPlansRevenueTable.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminFinancePlanRevenueAnalytics() {
  const t = useTranslations();

  const {
    period,
    setPeriod,
    searchQuery,
    setSearchQuery,
    sortKey,
    sortDir,
    handleSort,
    sortedData,
    aggregates,
    aggregatesComplete,
    isPending,
    isError, retry, currentPage, totalPages, totalItems, setCurrentPage,
  } = useAdminPlansRevenueLogic();

  if (isError) {
    return (
      <div role="alert" className="p-6 text-center text-danger-text">
        <p>{t('plans.admin_plans_revenue.text_71436fe853')}</p>
        <button type="button" onClick={() => void retry()} className="mt-3 min-h-11 min-w-11 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base" data-testid="plans-revenue-analytics-plans-revenue-analytics-retry">{t('plans.admin_plans_revenue.retry')}</button>
      </div>
    );
  }

  return (
    <main className="p-4 sm:p-6 space-y-6 w-full bg-page">
      {/* Header */}
      <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-warning to-transparent" />
        <div className="relative min-w-0">
          <h1 className="text-page-title font-extrabold text-text-primary tracking-tight flex items-center gap-2.5">
            <IndianRupee className="text-primary shrink-0" size={18} strokeWidth={2} aria-hidden="true" />
            {t('plans.admin_plans_revenue.text_fbb4303165')}</h1>
          <p className="text-sm text-secondary mt-1">
            {t('plans.admin_plans_revenue.text_47e0d7476a')}</p>
        </div>

        <div className="relative w-full sm:w-auto sm:shrink-0">
          <AdminPlansRevenuePeriodSelector period={period} onPeriodChange={setPeriod} />
        </div>
      </header>

      {isPending ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {['revenue-1', 'revenue-2', 'revenue-3', 'revenue-4'].map((id) => <div key={id} className="h-28 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />)}
          </div>
          <div className="h-72 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
          <AdminNavigationLayoutTableSkeleton rows={8} cols={6} />
        </>
      ) : (
        <>
          {aggregatesComplete ? (
            <>
              <AdminFinancePlanRevenueAnalyticsSectionErrorBoundary sectionId="kpis" onRetry={() => void retry()}>
                <AdminPlansRevenueKPIs aggregates={aggregates} />
              </AdminFinancePlanRevenueAnalyticsSectionErrorBoundary>
              <AdminFinancePlanRevenueAnalyticsSectionErrorBoundary sectionId="charts" onRetry={() => void retry()}>
                <AdminPlansRevenueCharts data={sortedData} />
              </AdminFinancePlanRevenueAnalyticsSectionErrorBoundary>
            </>
          ) : (
            <p role="status" className="rounded-lg border border-warning bg-warning-bg p-3 text-sm text-warning-text" data-testid="plans-revenue-analytics-plans-revenue-analytics-status-region">{t('plans.admin_plans_revenue.aggregateScopeUnavailable')}</p>
          )}

          {/* Table Controls & Table */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <h2 className="text-lg font-bold text-text-primary w-full sm:w-auto">{t('plans.admin_plans_revenue.text_1210e4e75d')}</h2>
              <div className="relative w-full sm:w-72">
                <span className="absolute inset-y-0 start-3 flex items-center"><Search size={18} className="text-disabled" aria-hidden="true" strokeWidth={2}/></span>
                <input
                  type="text"
                  placeholder={t('plans.admin_plans_revenue.text_a04247f58d')}
                  aria-label={t('plans.admin_plans_revenue.text_a04247f58d')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full ps-10 pe-4 py-2 bg-input border border-border rounded-xl text-sm text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out min-h-11"
                 data-testid="admin_plans-admin_plans-revenue-main-control"/>
              </div>
            </div>
            <AdminFinancePlanRevenueAnalyticsSectionErrorBoundary sectionId="revenue-table" onRetry={() => void retry()}>
              <AdminPlansRevenueTable
                data={sortedData}
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={handleSort}
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalItems}
                onPageChange={setCurrentPage}
              />
            </AdminFinancePlanRevenueAnalyticsSectionErrorBoundary>
          </div>
        </>
      )}
    </main>
  );
}
