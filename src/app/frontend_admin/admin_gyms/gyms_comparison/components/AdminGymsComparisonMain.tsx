"use client";
// RESPONSIBILITY: Renders the primary interactive view for Admin Gyms Comparison backed by useAdminGymsComparisonLogic.
// DATA FLOW: useAdminGymsComparisonLogic -> AdminGymsComparisonMain -> KPI, chart, filter, empty/error, and table views.

import { useTranslations } from 'next-intl';
import { AlertTriangle, Building2, BarChart3, Download, Printer, RotateCcw, Search, X } from 'lucide-react';
import { useAdminGymsComparisonLogic } from '@/app/frontend_admin/admin_gyms/gyms_comparison/hooks/useAdminGymsComparisonLogic';
import {
  COMPARISON_METRIC_FILTER_OPTIONS,
  COMPARISON_MIN_SELECTED_BRANCHES,
} from '@/app/frontend_admin/admin_gyms/gyms_comparison/constants/AdminGymsComparisonConstants';
import AdminGymsComparisonSectionErrorBoundary from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonSectionErrorBoundary';
import { AdminGymsComparisonKpis } from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonKpis';
import { AdminGymsComparisonCharts } from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonCharts';
import { AdminGymsComparisonTable } from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonTable';
import { AdminGymsComparisonEmptyState } from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonEmptyState';
import AdminGymsComparisonSkeleton from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonSkeleton';

export default function AdminGymsComparisonMain() {
  const t = useTranslations();
  const {
    allBranches,
    filteredBranchesList,
    branches,
    selectedBranchIds,
    metricFilter,
    setMetricFilter,
    branchSearch,
    setBranchSearch,
    toggleBranch,
    highlights,
    maxRevenue,
    maxMembers,
    formatCurrency,
    handleExportCsv,
    handlePrint,
    isPending,
    isError,
    retry,
  } = useAdminGymsComparisonLogic();

  if (isPending) {
    return <AdminGymsComparisonSkeleton />;
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="min-h-96 flex flex-col items-center justify-center text-center p-6 bg-card rounded-2xl border border-border mt-4 shadow-card"
        data-testid="admin_gyms_comparison-error-state"
      >
        <AlertTriangle className="text-danger-text mb-4" size={24} strokeWidth={2} aria-hidden="true" />
        <h2 className="text-lg font-bold text-text-primary mb-2">{t('admin_gyms_comparison.error_title')}</h2>
        <p className="text-sm text-secondary max-w-md mb-4">{t('admin_gyms_comparison.error_description')}</p>
        <button
          type="button"
          onClick={() => void retry()}
          className="inline-flex min-h-11 min-w-11 items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base font-semibold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          data-testid="admin_gyms_comparison-retry-btn"
        >
          <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
          <span>{t('admin_gyms_comparison.error_retry')}</span>
        </button>
      </div>
    );
  }

  return (
    <main className="space-y-6 p-4 sm:p-6 min-h-full bg-page text-text-primary">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-primary-subtle text-primary border border-border">
              <BarChart3 size={22} strokeWidth={2} aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold text-text-primary">{t('admin_gyms_comparison.title')}</h1>
          </div>
          <p className="mt-1 text-sm text-secondary">{t('admin_gyms_comparison.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!branches.length}
            className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
            data-testid="admin_gyms_comparison-export-csv"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('admin_gyms_comparison.export_csv')}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={!branches.length}
            className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
            data-testid="admin_gyms_comparison-print-btn"
          >
            <Printer size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('admin_gyms_comparison.print_report')}</span>
          </button>
        </div>
      </header>

      {!allBranches.length ? (
        <AdminGymsComparisonEmptyState onRetry={() => void retry()} />
      ) : (
        <>
          <AdminGymsComparisonSectionErrorBoundary sectionId="kpis">
            <AdminGymsComparisonKpis highlights={highlights} formatCurrency={formatCurrency} />
          </AdminGymsComparisonSectionErrorBoundary>

          <section className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                  {t('admin_gyms_comparison.compare_gyms')}
                </span>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-input text-secondary border border-border">
                  {t('admin_gyms_comparison.selected_count', {
                    count: selectedBranchIds.length,
                    min: COMPARISON_MIN_SELECTED_BRANCHES,
                  })}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                <div className="relative w-full sm:w-auto sm:min-w-44">
                  <Search size={14} className="absolute start-2.5 top-1/2 -translate-y-1/2 text-secondary pointer-events-none" aria-hidden="true" />
                  <label htmlFor="admin-gyms-comparison-search" className="sr-only">
                    {t('admin_gyms_comparison.search_aria')}
                  </label>
                  <input
                    id="admin-gyms-comparison-search"
                    type="text"
                    value={branchSearch}
                    onChange={(event) => setBranchSearch(event.target.value)}
                    placeholder={t('admin_gyms_comparison.search_branches')}
                    className="w-full min-h-11 ps-8 pe-11 py-1.5 bg-input border border-border rounded-lg text-xs text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                    data-testid="admin_gyms_comparison-search-input"
                  />
                  {branchSearch && (
                    <button
                      type="button"
                      onClick={() => setBranchSearch('')}
                      className="absolute end-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-secondary hover:text-primary rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      aria-label={t('admin_gyms_comparison.clear_search')}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 border border-border rounded-xl p-1 bg-surface-highlight overflow-x-auto max-w-full">
                  {COMPARISON_METRIC_FILTER_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setMetricFilter(option.value)}
                      aria-pressed={metricFilter === option.value}
                      className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                        metricFilter === option.value
                          ? 'bg-card text-text-primary shadow-sm'
                          : 'text-secondary hover:text-primary'
                      }`}
                    >
                      {t(option.labelKey)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="max-h-28 overflow-y-auto custom-scrollbar flex flex-wrap items-center gap-2 pt-2 border-t border-border">
              {filteredBranchesList.length === 0 ? (
                <p className="text-xs text-secondary py-2">
                  {t('admin_gyms_comparison.no_matching_gyms', { query: branchSearch })}
                </p>
              ) : (
                filteredBranchesList.map((branch) => {
                  const isChecked = selectedBranchIds.includes(branch.id);
                  const cannotDeselect = isChecked && selectedBranchIds.length <= COMPARISON_MIN_SELECTED_BRANCHES;
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => toggleBranch(branch.id)}
                      aria-pressed={isChecked}
                      title={cannotDeselect ? t('admin_gyms_comparison.min_selection_hint') : undefined}
                      className={`inline-flex min-h-11 min-w-11 items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                        isChecked
                          ? 'border-primary bg-primary text-on-primary shadow-sm'
                          : 'border-border bg-surface-highlight text-secondary hover:text-primary hover:border-primary'
                      }`}
                    >
                      <Building2 size={14} strokeWidth={2} aria-hidden="true" />
                      <span>{branch.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          <AdminGymsComparisonSectionErrorBoundary sectionId="charts">
            <AdminGymsComparisonCharts
              branches={branches}
              maxRevenue={maxRevenue}
              maxMembers={maxMembers}
              formatCurrency={formatCurrency}
            />
          </AdminGymsComparisonSectionErrorBoundary>

          <AdminGymsComparisonSectionErrorBoundary sectionId="table">
            <AdminGymsComparisonTable
              branches={branches}
              metricFilter={metricFilter}
              formatCurrency={formatCurrency}
            />
          </AdminGymsComparisonSectionErrorBoundary>
        </>
      )}
    </main>
  );
}
