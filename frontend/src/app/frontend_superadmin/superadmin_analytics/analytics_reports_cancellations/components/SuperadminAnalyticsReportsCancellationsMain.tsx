// RESPONSIBILITY: Root client orchestrator for analytics_reports_cancellations with URL filters and error boundaries.
'use client';

import { useId } from 'react';

import { AlertTriangle, FileBarChart, RefreshCcw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SuperadminAnalyticsReportsCancellationsPanel } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/components/reports_center_tabs/SuperadminAnalyticsReportsCancellationsPanel';
import SuperadminAnalyticsReportsCancellationsPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/components/SuperadminAnalyticsReportsCancellationsPageSuspenseSkeleton';
import { SuperadminAnalyticsReportsCancellationsSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/components/SuperadminAnalyticsReportsCancellationsSectionErrorBoundary';
import { SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/config/superadmin_analytics_reports_cancellations.url_config';
import { SUPERADMIN_REPORT_PLAN_OPTIONS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/constants/superadmin_analytics_reports_cancellations.constants';
import { useSuperadminAnalyticsReportsCancellationsPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/hooks/useSuperadminAnalyticsReportsCancellationsPage';

/**
 * @description Orchestrates header navigation, live search/plan filters, and cancellations report surface.
 * @dependencies Uses useSuperadminAnalyticsReportsCancellationsPage, centralized routes, and section error boundary.
 * @edge-case Preserves filter controls across loading/error states and surfaces layered error recovery.
 */
export function SuperadminAnalyticsReportsCancellationsMain() {
  const t = useTranslations('superadmin_analytics_reports');
  const searchInputId = useId();
  const planSelectId = useId();
  const {
    data,
    isPending,
    isError,
    errorMessage,
    refetch,
    searchQuery,
    setSearchQuery,
    planFilter,
    setPlanFilter,
    isFiltered,
    clearFilters,
  } = useSuperadminAnalyticsReportsCancellationsPage();

  const totalCancelledRevenue = data.reduce((sum, row) => sum + row.mrr, 0);
  const avgDaysActive = data.length
    ? Math.round(data.reduce((sum, row) => sum + row.daysActive, 0) / data.length)
    : 0;

  const inputClass =
    'min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base';

  const renderContent = () => {
    if (isPending) {
      return <SuperadminAnalyticsReportsCancellationsPageSuspenseSkeleton />;
    }

    if (isError) {
      return (
        <div
          className="flex flex-col items-center gap-3 rounded-2xl border border-danger-text bg-danger-bg p-6 text-center text-danger-text shadow-card"
          role="alert"
          data-testid="analytics_reports_cancellations-error-state"
        >
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
          <p className="text-sm font-medium">{errorMessage ?? t('ui.reports_could_not_be_loaded_56a2a15d')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-11 inline-flex items-center justify-center gap-2 rounded-lg border border-danger-text bg-card hover:bg-surface-hover px-4 py-2 text-sm font-semibold text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base cursor-pointer"
          >
            <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
            {t('ui.retry_6327b4e5')}
          </button>
        </div>
      );
    }

    return (
      <SuperadminAnalyticsReportsCancellationsSectionErrorBoundary>
        <SuperadminAnalyticsReportsCancellationsPanel
          cancellationsData={data}
          totalCancelledRevenue={totalCancelledRevenue}
          avgDaysActive={avgDaysActive}
          isFiltered={isFiltered}
          onClearFilters={clearFilters}
        />
      </SuperadminAnalyticsReportsCancellationsSectionErrorBoundary>
    );
  };

  return (
    <section className="space-y-5 min-w-0" data-testid="analytics_reports_cancellations-main-ready">
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary break-words">
            {t('ui.reports_tab_cancellations')}
          </h1>
          <p className="text-sm text-text-secondary mt-1 break-words">
            {t('ui.cancellations_report_subtitle')}
          </p>
        </div>

        <Link
          href={SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES.REPORTS_CENTER}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card hover:bg-surface-hover px-4 py-2 text-xs sm:text-sm font-semibold text-primary-text motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page shrink-0 self-start sm:self-auto"
        >
          <FileBarChart size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.reports_amp_exports_63fb7a20')}
        </Link>
      </header>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
        <div className="relative flex-1 min-w-48 sm:max-w-xs">
          <label htmlFor={searchInputId} className="sr-only">
            {t('ui.search_reports_by_gym_fe6c60bd')}
          </label>
          <Search
            size={18}
            strokeWidth={2}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={searchInputId}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('ui.search_by_gym_name_ccb58215')}
            className={`${inputClass} ps-10 pe-11 w-full`}
            data-testid="analytics_reports_cancellations-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t('ui.clear_search')}
              className="min-w-11 min-h-11 inline-flex items-center justify-center absolute end-0.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <label htmlFor={planSelectId} className="sr-only">
          {t('ui.table_plan')}
        </label>
        <select
          id={planSelectId}
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className={`${inputClass} cursor-pointer`}
          data-testid="analytics_reports_cancellations-plan-select"
        >
          {SUPERADMIN_REPORT_PLAN_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.labelKey)}
            </option>
          ))}
        </select>

        {isFiltered && (
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-11 text-xs text-danger-text font-semibold px-3 py-2 rounded-xl border border-danger-text bg-danger-bg hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('ui.clear_all')}
          </button>
        )}
      </div>

      {renderContent()}
    </section>
  );
}
