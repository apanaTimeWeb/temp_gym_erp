// RESPONSIBILITY: Renders the Usage Meters dashboard layout, date-range controls, loading skeletons, empty state, and error recovery UI.
'use client';

import { useLocale, useTranslations } from 'next-intl';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';
import { useUrlState } from '@/hooks/useUrlState';

import SuperadminBillingUsageMetersDashboardCard from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/components/usage_meters_dashboard_main/SuperadminBillingUsageMetersDashboardCard';
import SuperadminBillingUsageMetersDashboardEmptyState from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/components/usage_meters_dashboard_states_and_feedback/SuperadminBillingUsageMetersDashboardEmptyState';
import SuperadminBillingUsageMetersDashboardSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/components/usage_meters_dashboard_states_and_feedback/SuperadminBillingUsageMetersDashboardSectionErrorBoundary';
import {
  SUPERADMIN_BILLING_USAGE_METERS_CUSTOM_DATE_RANGE,
  SUPERADMIN_BILLING_USAGE_METERS_DATE_RANGE_OPTIONS,
  SUPERADMIN_BILLING_USAGE_METERS_DEFAULT_DATE_RANGE,
} from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/constants/superadmin_billing_usage_meters_dashboard.constants';
import { useSuperadminBillingUsageMetersDashboardPage } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/hooks/useSuperadminBillingUsageMetersDashboardPage';
import { isValidUsageDate } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/utils/SuperadminBillingUsageMetersDashboardUtils';

import type { UsageMeter } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/types/superadmin_billing_usage_meters_dashboard.types';

/**
 * @description Root client orchestrator for Usage Meters Dashboard. Syncs date-range filters with URL params and delegates data fetching to useSuperadminBillingUsageMetersDashboardPage.
 * @dependencies SearchableDropdown, useUrlState, useSuperadminBillingUsageMetersDashboardPage
 * @edge-case Guards invalid or inverted custom date intervals before issuing queries; isolates sections via SectionErrorBoundary.
 */
export default function SuperadminBillingUsageMetersDashboardMain() {
  const t = useTranslations('superadmin_billing_usage_meters');
  const locale = useLocale();
  const { getParam, setParam } = useUrlState();
  const requestedDateRange = getParam('range', SUPERADMIN_BILLING_USAGE_METERS_DEFAULT_DATE_RANGE);
  const supportedRanges: readonly string[] = SUPERADMIN_BILLING_USAGE_METERS_DATE_RANGE_OPTIONS.map(
    (option) => option.value,
  );
  const dateRange = supportedRanges.includes(requestedDateRange)
    ? requestedDateRange
    : SUPERADMIN_BILLING_USAGE_METERS_DEFAULT_DATE_RANGE;
  const requestedCustomFrom = getParam('from', '');
  const requestedCustomTo = getParam('to', '');
  const customFrom = isValidUsageDate(requestedCustomFrom) ? requestedCustomFrom : '';
  const customTo = isValidUsageDate(requestedCustomTo) ? requestedCustomTo : '';
  const hasInvalidCustomDate =
    dateRange === SUPERADMIN_BILLING_USAGE_METERS_CUSTOM_DATE_RANGE &&
    ((Boolean(requestedCustomFrom) && !isValidUsageDate(requestedCustomFrom)) ||
      (Boolean(requestedCustomTo) && !isValidUsageDate(requestedCustomTo)));
  const isInvertedCustomRange =
    dateRange === SUPERADMIN_BILLING_USAGE_METERS_CUSTOM_DATE_RANGE &&
    Boolean(customFrom && customTo && customFrom > customTo);
  const hasInvalidCustomRange = hasInvalidCustomDate || isInvertedCustomRange;
  const queryParams =
    dateRange === SUPERADMIN_BILLING_USAGE_METERS_CUSTOM_DATE_RANGE
      ? { range: dateRange, ...(customFrom ? { from: customFrom } : {}), ...(customTo ? { to: customTo } : {}) }
      : { range: dateRange };
  const query = useSuperadminBillingUsageMetersDashboardPage(queryParams, !hasInvalidCustomRange);
  const { data: queryData, isPending, isError, refetch } = query;

  const displayMeters = hasInvalidCustomRange ? [] : (queryData?.data ?? []);

  const renderContent = () => {
    if (hasInvalidCustomRange || (isError && !queryData)) {
      return null;
    }
    if (isPending) {
      return (
        <div
          className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
          aria-busy="true"
          data-testid="superadmin_billing_usage_meters-superadmin-usage-meters-main-loading"
        >
          {[1, 2, 3].map((item) => (
            <div key={`skeleton-${item}`} className="min-h-80 space-y-4 rounded-2xl border border-border bg-card p-6">
              <div className="h-6 w-2/3 rounded bg-skeleton-base motion-safe:animate-pulse" />
              <div className="h-3 w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
              <div className="h-3 w-5/6 rounded bg-skeleton-base motion-safe:animate-pulse" />
              <div className="h-3 w-3/4 rounded bg-skeleton-base motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      );
    }
    if (displayMeters.length === 0) {
      return <SuperadminBillingUsageMetersDashboardEmptyState />;
    }
    return (
      <div
        className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
        data-testid="superadmin_billing_usage_meters-superadmin-usage-meters-main-page-ready"
      >
        {displayMeters.map((meter: UsageMeter) => (
          <SuperadminBillingUsageMetersDashboardCard key={meter.id} meter={meter} locale={locale} />
        ))}
      </div>
    );
  };

  return (
    <div className="w-full min-w-0 space-y-6">
      {isError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger bg-danger-bg p-3 text-sm text-danger-text" role="alert">
          <span>{t('ui.failed_to_load_usage_meters')}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 min-w-11 items-center rounded-lg px-2 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            {t('ui.try_again_d876a9fe')}
          </button>
        </div>
      ) : null}

      <SuperadminBillingUsageMetersDashboardSectionErrorBoundary>
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card lg:flex-row lg:items-center">
          <div className="min-w-0">
            <h1 className="text-page-title font-bold text-text-primary">{t('ui.usage_meters_83ceafa1')}</h1>
            <p className="mt-1 text-sm text-text-secondary">
              {t('ui.monitor_gym_resource_consumption_and_billing_c0c9399b')}
            </p>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto">
            <div className="relative w-full sm:w-48">
              <SearchableDropdown
                data-testid="superadmin_billing_usage_meters-superadmin-usage-meters-main-date-range"
                value={dateRange}
                onChange={(val) => setParam('range', String(val))}
                options={SUPERADMIN_BILLING_USAGE_METERS_DATE_RANGE_OPTIONS.map((option) => ({
                  label: t(option.labelKey),
                  value: option.value,
                }))}
              />
            </div>

            {dateRange === SUPERADMIN_BILLING_USAGE_METERS_CUSTOM_DATE_RANGE ? (
              <div className="flex w-full flex-col gap-1 sm:w-auto">
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <label className="sr-only" htmlFor="superadmin-usage-meters-date-from">
                    {t('ui.from_date')}
                  </label>
                  <input
                    id="superadmin-usage-meters-date-from"
                    type="date"
                    aria-invalid={hasInvalidCustomRange || undefined}
                    aria-describedby={hasInvalidCustomRange ? 'superadmin-usage-meters-date-range-error' : undefined}
                    value={customFrom}
                    onChange={(e) => setParam('from', e.target.value)}
                    className="min-h-11 w-full sm:w-auto rounded-xl border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    data-testid="superadmin_billing_usage_meters-superadmin-usage-meters-main-usage-meters-main-date"
                  />
                  <label className="sr-only" htmlFor="superadmin-usage-meters-date-to">
                    {t('ui.to_date')}
                  </label>
                  <span className="hidden text-text-secondary sm:inline" aria-hidden="true">
                    {t('ui.to_01b6e203')}
                  </span>
                  <input
                    id="superadmin-usage-meters-date-to"
                    type="date"
                    aria-invalid={hasInvalidCustomRange || undefined}
                    aria-describedby={hasInvalidCustomRange ? 'superadmin-usage-meters-date-range-error' : undefined}
                    value={customTo}
                    onChange={(e) => setParam('to', e.target.value)}
                    className="min-h-11 w-full sm:w-auto rounded-xl border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    data-testid="superadmin_billing_usage_meters-superadmin-usage-meters-main-meters-main-date-2"
                  />
                </div>
                {hasInvalidCustomRange ? (
                  <p
                    className="text-xs text-danger-text"
                    role="alert"
                    id="superadmin-usage-meters-date-range-error"
                    data-testid="superadmin_billing_usage_meters-invalid-date-range"
                  >
                    {t('ui.invalid_date_range')}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      </SuperadminBillingUsageMetersDashboardSectionErrorBoundary>

      <SuperadminBillingUsageMetersDashboardSectionErrorBoundary>
        {renderContent()}
      </SuperadminBillingUsageMetersDashboardSectionErrorBoundary>
    </div>
  );
}
