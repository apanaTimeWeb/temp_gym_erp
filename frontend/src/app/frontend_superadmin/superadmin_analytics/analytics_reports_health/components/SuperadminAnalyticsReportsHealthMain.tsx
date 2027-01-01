// RESPONSIBILITY: Orchestrates Tenant Health header, URL-synced filter bar, section boundary, and data table.
'use client';
import { ArrowLeft, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import { SuperadminAnalyticsReportsHealthPanel } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/reports_center_tabs/SuperadminAnalyticsReportsHealthPanel';
import SuperadminAnalyticsReportsHealthSectionError from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/SuperadminAnalyticsReportsHealthSectionError';
import SuperadminAnalyticsReportsHealthSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/SuperadminAnalyticsReportsHealthSectionErrorBoundary';
import { SUPERADMIN_ANALYTICS_REPORTS_HEALTH_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/config/superadmin_analytics_reports_health.url_config';
import {
  SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS,
  SUPERADMIN_REPORT_PLAN_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/constants/superadmin_analytics_reports_health.constants';
import { useSuperadminAnalyticsReportsHealthPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/hooks/useSuperadminAnalyticsReportsHealthPage';
import { getSuperadminAnalyticsReportsHealthPresetRange } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthDateRangeUtils';

export function SuperadminAnalyticsReportsHealthMain() {
  const t = useTranslations('superadmin_analytics_reports');
  const vm = useSuperadminAnalyticsReportsHealthPage();

  const handlePresetSelect = (presetValue: string) => {
    const { from, to } = getSuperadminAnalyticsReportsHealthPresetRange(presetValue);
    vm.handlePresetChange(presetValue, from, to);
  };

  let healthContent = (
    <SuperadminAnalyticsReportsHealthSectionErrorBoundary onReset={() => void vm.refetch()}>
      <SuperadminAnalyticsReportsHealthPanel sortedHealthData={vm.data} />
    </SuperadminAnalyticsReportsHealthSectionErrorBoundary>
  );
  if (vm.isPending) {
    healthContent = (
      <div
        aria-busy="true"
        role="status"
        aria-label={t('ui.route_loading')}
        className="h-64 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
      />
    );
  } else if (vm.isError) {
    healthContent = (
      <SuperadminAnalyticsReportsHealthSectionError error={vm.error} onRetry={() => void vm.refetch()} />
    );
  }

  return (
    <section
      className="min-w-0 space-y-5"
      data-testid="superadmin_analytics_reports_health-main-ready"
    >
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary break-words">
            {t('ui.reports_tab_health')}
          </h1>
          <p className="mt-1 text-sm text-text-secondary break-words">{t('ui.health_table_caption')}</p>
        </div>
        <Link
          href={SUPERADMIN_ANALYTICS_REPORTS_HEALTH_ROUTES.REPORTS_CENTER}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-input px-4 py-2 text-xs font-semibold text-primary-text hover:bg-surface-hover sm:text-sm motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.back_to_reports_center')}
        </Link>
      </header>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-card lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full min-h-11 rounded-xl border border-border-input bg-input sm:w-48">
            <SearchableDropdown
              aria-label={t('ui.health_preset_label')}
              data-testid="analytics_reports_health-preset-filter"
              value={vm.datePreset}
              onChange={(value) => handlePresetSelect(String(value))}
              options={SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS.map((opt) => ({
                label: t(`ui.date_preset_${opt.value.toLowerCase()}`),
                value: opt.value,
              }))}
              className="border-transparent bg-transparent"
            />
          </div>
          <input
            aria-label={t('ui.report_start_date_fd8ba7d4')}
            type="date"
            value={vm.dateFrom}
            max={vm.dateTo || undefined}
            onChange={vm.handleDateChange('startDate')}
            className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 py-2 text-xs text-text-primary sm:w-auto sm:text-sm focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="analytics_reports_health-start-date"
          />
          <span className="text-xs text-text-secondary sm:text-sm">{t('ui.to_01b6e203')}</span>
          <input
            aria-label={t('ui.report_end_date_a98a1800')}
            type="date"
            value={vm.dateTo}
            min={vm.dateFrom || undefined}
            onChange={vm.handleDateChange('endDate')}
            className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 py-2 text-xs text-text-primary sm:w-auto sm:text-sm focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="analytics_reports_health-end-date"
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
              data-testid="analytics_reports_health-search-input"
            />
          </div>
          <div className="w-full sm:w-44">
            <SearchableDropdown
              aria-label={t('ui.health_plan')}
              data-testid="analytics_reports_health-plan-filter"
              value={vm.planFilter}
              onChange={(value) => vm.setPlanFilter(String(value))}
              options={SUPERADMIN_REPORT_PLAN_OPTIONS.map((opt) => ({
                label: t(`ui.plan_${opt.value.toLowerCase()}`),
                value: opt.value,
              }))}
            />
          </div>
        </div>
      </div>

      {healthContent}
    </section>
  );
}
