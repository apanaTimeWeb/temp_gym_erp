"use client";
// RESPONSIBILITY: Coordinates cross-domain executive performance analytics and owned report links.
// DATA FLOW: useAdminReportsCrossDomainOverview → KPI strip, ApexCharts view, branch benchmarks, catalog grid.

import Link from 'next/link';
import { BarChart3, Download, FileBarChart, Loader2, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { ADMIN_REPORTS_CHART_TABS } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/constants/AdminReportsCrossDomainOverviewConstants';
import { ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/config/admin_reports_cross_domain_overview.url_config';
import { useAdminReportsCrossDomainOverview } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/hooks/useAdminReportsCrossDomainOverview';
import { formatAdminReportsPercent } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/utils/AdminReportsCrossDomainOverviewFormatters';
import AdminReportsCrossDomainOverviewBranchBenchmarks from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/components/AdminReportsCrossDomainOverviewBranchBenchmarks';
import AdminReportsCrossDomainOverviewCatalogGrid from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/components/AdminReportsCrossDomainOverviewCatalogGrid';
import AdminReportsCrossDomainOverviewChart from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/components/AdminReportsCrossDomainOverviewChart';
import AdminReportsCrossDomainOverviewKpiStrip from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/components/AdminReportsCrossDomainOverviewKpiStrip';
import AdminReportsCrossDomainOverviewSectionErrorBoundary from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/components/AdminReportsCrossDomainOverviewSectionErrorBoundary';

/** Executive cross-domain analytics workspace and owning-domain report catalog. */
export default function AdminReportsCrossDomainOverview() {
  const t = useTranslations();
  const locale = useLocale();
  const {
    activeChartTab,
    setActiveChartTab,
    overview,
    isPending,
    isFetching,
    isError,
    refetch,
  } = useAdminReportsCrossDomainOverview();

  const hasAnalyticsContent =
    overview !== null && (overview.monthlyTrends.length > 0 || overview.branchBenchmarks.length > 0);

  return (
    <main className="w-full space-y-6 p-4 sm:p-6" data-testid="admin-reports-cross-domain-overview">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-2">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <span className="shrink-0 rounded-xl border border-border bg-primary-subtle p-2.5 text-primary">
              <FileBarChart size={18} strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="text-page-title font-extrabold text-text-primary">
                {t('admin_navigation.AdminNavigation.reportsCatalog.title')}
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-secondary">
                {t('reports_cross_domain_overview.intro')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Link
              href={ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.gymsComparison}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
            >
              <BarChart3 size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('reports_cross_domain_overview.actions.gymComparison')}</span>
            </Link>
            <Link
              href={ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.dataExport}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
            >
              <Download size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('reports_cross_domain_overview.actions.exportRawData')}</span>
            </Link>
          </div>
        </div>
      </header>

      <section
        className="space-y-6 rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card"
        aria-label={t('reports_cross_domain_overview.executive.sectionAria')}
      >
        <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3 size={18} strokeWidth={2} className="shrink-0 text-primary" aria-hidden="true" />
            <h2 className="truncate text-base font-bold text-text-primary">
              {t('reports_cross_domain_overview.executive.heading')}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <div
              className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-surface-highlight p-1"
              role="group"
              aria-label={t('reports_cross_domain_overview.chartTabs.groupAria')}
            >
              {ADMIN_REPORTS_CHART_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveChartTab(tab.id)}
                  aria-pressed={activeChartTab === tab.id}
                  className={`min-h-11 min-w-11 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base ${
                    activeChartTab === tab.id
                      ? 'bg-card text-text-primary shadow-card'
                      : 'text-secondary hover:text-primary-text'
                  }`}
                >
                  {t(tab.labelKey)}
                </button>
              ))}
            </div>
            {overview && (
              <span className="hidden lg:inline rounded-full bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text">
                {t('reports_cross_domain_overview.executive.networkHealth', {
                  percent: formatAdminReportsPercent(overview.summary.networkHealthPercent, locale),
                })}
              </span>
            )}
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              aria-label={t('reports_cross_domain_overview.actions.refresh')}
              data-testid="admin_reports_cross_domain_overview-refresh"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-card px-3 text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:opacity-60 motion-safe:transition-colors motion-safe:duration-base"
            >
              {isFetching ? (
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-safe:duration-base" aria-hidden="true" />
              ) : (
                <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {isPending ? (
          <div className="space-y-4" role="status" aria-live="polite" aria-busy="true" aria-label={t('reports_cross_domain_overview.accessibility.loading')} data-testid="admin_reports_cross_domain_overview-loading">
            <span className="sr-only">{t('reports_cross_domain_overview.accessibility.loading')}</span>
            <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
              <div className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
              <div className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
            </div>
            <div aria-hidden="true" className="h-64 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-border bg-danger-bg p-6 text-center space-y-3" role="alert" data-testid="admin_reports_cross_domain_overview-error">
            <p className="text-sm font-semibold text-danger-text">{t('reports_cross_domain_overview.error.title')}</p>
            <p className="text-xs text-secondary">{t('reports_cross_domain_overview.error.description')}</p>
            <button
              type="button"
              onClick={() => refetch()}
              data-testid="admin_reports_cross_domain_overview-retry"
              className="inline-flex min-h-11 min-w-28 items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
            >
              {t('reports_cross_domain_overview.error.retry')}
            </button>
          </div>
        ) : !hasAnalyticsContent ? (
          <div className="rounded-xl border border-border bg-surface-highlight p-6 text-center space-y-1" role="status" data-testid="admin_reports_cross_domain_overview-empty">
            <p className="text-sm font-semibold text-text-primary">{t('reports_cross_domain_overview.executive.emptyTitle')}</p>
            <p className="text-xs text-secondary">{t('reports_cross_domain_overview.executive.emptyDescription')}</p>
          </div>
        ) : (
          <>
            <AdminReportsCrossDomainOverviewSectionErrorBoundary sectionId="kpis">
              <AdminReportsCrossDomainOverviewKpiStrip summary={overview.summary} />
            </AdminReportsCrossDomainOverviewSectionErrorBoundary>
            <AdminReportsCrossDomainOverviewSectionErrorBoundary sectionId="chart">
              <AdminReportsCrossDomainOverviewChart
                activeChartTab={activeChartTab}
                currencyCode={overview.summary.currencyCode}
                monthlyTrends={overview.monthlyTrends}
              />
            </AdminReportsCrossDomainOverviewSectionErrorBoundary>
            <AdminReportsCrossDomainOverviewSectionErrorBoundary sectionId="branches">
              <AdminReportsCrossDomainOverviewBranchBenchmarks
                branches={overview.branchBenchmarks}
                currencyCode={overview.summary.currencyCode}
                operatingFacilityCount={overview.summary.operatingFacilityCount}
              />
            </AdminReportsCrossDomainOverviewSectionErrorBoundary>
          </>
        )}
      </section>

      <AdminReportsCrossDomainOverviewSectionErrorBoundary sectionId="catalog">
        <AdminReportsCrossDomainOverviewCatalogGrid />
      </AdminReportsCrossDomainOverviewSectionErrorBoundary>
    </main>
  );
}
