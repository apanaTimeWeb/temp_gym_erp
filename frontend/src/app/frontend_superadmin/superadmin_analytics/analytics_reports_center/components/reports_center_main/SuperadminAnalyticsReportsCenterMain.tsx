// RESPONSIBILITY: Orchestrates Reports Center header, KPI projections, URL-synced filters, sibling tab links, and Revenue view.
'use client';
import { useEffect } from 'react';

import { Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import { SuperadminAnalyticsReportsCenterSummaryCards } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/reports_center_dashboard_widgets/SuperadminAnalyticsReportsCenterSummaryCards';
import { SuperadminAnalyticsReportsCenterDatePresetDropdown } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/reports_center_forms_and_filters/SuperadminAnalyticsReportsCenterDatePresetDropdown';
import { SuperadminAnalyticsReportsCenterExportButton } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/reports_center_forms_and_filters/SuperadminAnalyticsReportsCenterExportButton';
import { SuperadminAnalyticsReportsCenterRevenueTab } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/reports_center_tabs/SuperadminAnalyticsReportsCenterRevenueTab';
import SuperadminAnalyticsReportsCenterSectionError from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/SuperadminAnalyticsReportsCenterSectionError';
import SuperadminAnalyticsReportsCenterSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/SuperadminAnalyticsReportsCenterSectionErrorBoundary';
import SuperadminAnalyticsReportsCenterSectionLoading from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/SuperadminAnalyticsReportsCenterSectionLoading';
import { SUPERADMIN_ANALYTICS_REPORTS_CENTER_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/config/superadmin_analytics_reports_center.url_config';
import { SUPERADMIN_REPORT_PLAN_OPTIONS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/constants/superadmin_analytics_reports_center.constants';
import { useSuperadminAnalyticsReportsCenterMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/hooks/useSuperadminAnalyticsReportsCenterMain';
import { formatSuperadminAnalyticsReportsRangeLabel } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterDateRangeUtils';

import type { DatePreset } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/types/superadmin_analytics_reports_center_date_preset_dropdown.types';

export default function SuperadminAnalyticsReportsCenterMain() {
  const t = useTranslations('superadmin_analytics_reports');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();

  // EFFECT INTENT: Redirect legacy tab query parameters cleanly to their owning sibling submodules.
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'health' || tab === 'cancellations') {
      router.replace(`${SUPERADMIN_ANALYTICS_REPORTS_CENTER_ROUTES.REPORT(tab)}?${searchParams.toString()}`);
    }
  }, [router, searchParams]);

  const vm = useSuperadminAnalyticsReportsCenterMain();

  const dateLabel =
    vm.datePreset === 'CUSTOM'
      ? formatSuperadminAnalyticsReportsRangeLabel(vm.dateFrom, vm.dateTo, locale) || t('ui.custom_range')
      : t(`ui.date_preset_${vm.datePreset.toLowerCase()}`);

  const siblingQuery = new URLSearchParams({
    preset: vm.datePreset,
    startDate: vm.dateFrom,
    endDate: vm.dateTo,
    search: vm.searchQuery,
    planFilter: vm.planFilter,
  }).toString();

  let revenueSection = (
    <SuperadminAnalyticsReportsCenterSectionErrorBoundary onReset={vm.retryRevenue}>
      <SuperadminAnalyticsReportsCenterRevenueTab revenueData={vm.revenueData} />
    </SuperadminAnalyticsReportsCenterSectionErrorBoundary>
  );
  if (vm.revenueQuery.isPending) {
    revenueSection = <SuperadminAnalyticsReportsCenterSectionLoading />;
  } else if (vm.revenueQuery.isError) {
    revenueSection = <SuperadminAnalyticsReportsCenterSectionError onRetry={vm.retryRevenue} />;
  }

  return (
    <div className="space-y-5" data-testid="superadmin_analytics_reports-superadmin-reports-main-page-ready">
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h1 className="text-page-title font-bold text-text-primary">
              {t('ui.reports_center_title')}
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              {t('ui.revenue_reports_tenant_cancellations_analysi_5769b3de')}
            </p>
          </div>
          <div className="shrink-0">
            <SuperadminAnalyticsReportsCenterExportButton
              onExportCSV={vm.handleExportCSV}
              onExportPDF={vm.handleExportPDF}
              isExporting={vm.isExporting}
            />
          </div>
        </div>
      </section>

      <SuperadminAnalyticsReportsCenterSummaryCards
        totalMRR={vm.totalMRR}
        totalCancelledRevenue={vm.totalCancelledRevenue}
        cancellationsCount={vm.cancellationsData.length}
        avgHealthScore={vm.avgHealthScore}
        healthDataLength={vm.healthData.length}
        incomeChangePercent={vm.incomeChangePercent}
        dateSuffix={dateLabel}
      />

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-card lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <SuperadminAnalyticsReportsCenterDatePresetDropdown
            value={vm.datePreset as DatePreset}
            onChange={vm.handlePresetChange}
          />
          <input
            aria-label={t('ui.report_start_date_fd8ba7d4')}
            type="date"
            value={vm.dateFrom}
            max={vm.dateTo || undefined}
            onChange={vm.handleDateChange('startDate')}
            className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 py-2 text-xs text-text-primary sm:w-auto sm:text-sm focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="superadmin_analytics_reports-superadmin-reports-main-main-report-start-date"
          />
          <span className="text-xs text-text-secondary sm:text-sm">{t('ui.to_01b6e203')}</span>
          <input
            aria-label={t('ui.report_end_date_a98a1800')}
            type="date"
            value={vm.dateTo}
            min={vm.dateFrom || undefined}
            onChange={vm.handleDateChange('endDate')}
            className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 py-2 text-xs text-text-primary sm:w-auto sm:text-sm focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="superadmin_analytics_reports-superadmin-reports-main-main-report-end-date"
          />
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-56">
            <Search
              size={18}
              strokeWidth={2}
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <input
              aria-label={t('ui.search_reports_by_gym_fe6c60bd')}
              value={vm.searchQuery}
              onChange={(event) => vm.setSearch(event.target.value)}
              placeholder={t('ui.search_by_gym_name_ccb58215')}
              className="min-h-11 w-full rounded-xl border border-border-input bg-input py-2 ps-10 pe-3 text-xs text-text-primary sm:text-sm focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="superadmin_analytics_reports-superadmin-reports-main-search-reports-by-gym"
            />
          </div>
          <div className="w-full sm:w-44">
            <SearchableDropdown
              aria-label={t('ui.plan_all')}
              data-testid="superadmin_analytics_reports-superadmin-reports-main-plan-filter"
              value={vm.planFilter}
              onChange={(value) => vm.setPlanFilter(String(value))}
              options={SUPERADMIN_REPORT_PLAN_OPTIONS.map((option) => ({
                label: t(`ui.plan_${option.value.toLowerCase()}`),
                value: option.value,
              }))}
            />
          </div>
        </div>
      </div>

      <nav
        className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-card"
        aria-label={t('ui.reports_center_title')}
      >
        <Link
          href={SUPERADMIN_ANALYTICS_REPORTS_CENTER_ROUTES.MAIN}
          aria-current="page"
          className="inline-flex min-h-11 items-center rounded-xl border border-border-focus bg-primary-subtle px-4 text-xs font-semibold text-primary-text sm:text-sm motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('ui.reports_tab_revenue')}
        </Link>
        <Link
          href={`${SUPERADMIN_ANALYTICS_REPORTS_CENTER_ROUTES.CANCELLATIONS}?${siblingQuery}`}
          className="inline-flex min-h-11 items-center rounded-xl border border-transparent px-4 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary sm:text-sm motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('ui.reports_tab_cancellations')}
        </Link>
        <Link
          href={`${SUPERADMIN_ANALYTICS_REPORTS_CENTER_ROUTES.HEALTH}?${siblingQuery}`}
          className="inline-flex min-h-11 items-center rounded-xl border border-transparent px-4 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary sm:text-sm motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('ui.reports_tab_health')}
        </Link>
      </nav>

      {revenueSection}
    </div>
  );
}
