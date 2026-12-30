// RESPONSIBILITY: Renders cancellation reasons donut chart, KPI summary card, and responsive table.
'use client';

import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

import { CHART_COLORS } from '@/components/ui/ChartConstants';

import { SuperadminAnalyticsReportsCancellationsTableRow } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/components/reports_center_tabs/SuperadminAnalyticsReportsCancellationsTableRow';
import { SuperadminAnalyticsReportsCancellationsEmptyState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/components/SuperadminAnalyticsReportsCancellationsEmptyState';
import { useSuperadminAnalyticsReportsCancellationsTheme } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/hooks/useSuperadminAnalyticsReportsCancellationsTheme';
import { formatCurrency as SuperadminAnalyticsReportsFormatCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/utils/SuperadminAnalyticsReportsCancellationsFormatCurrency';

import type { SuperadminAnalyticsReportsCancellationsTabProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/types/superadmin_analytics_reports_cancellations_tab.types';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

const MOBILE_CARD_TABLE_CLASSES = [
  'w-full text-sm border-collapse text-start max-md:block max-md:min-w-0',
  'max-md:[&_thead]:sr-only max-md:[&_tbody]:block max-md:[&_tbody]:p-3',
  'max-md:[&_tbody_tr]:mb-3 max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:grid-cols-1 max-md:[&_tbody_tr]:w-full',
  'max-md:[&_tbody_tr]:rounded-xl max-md:[&_tbody_tr]:border max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:bg-card',
  'max-md:[&_tbody_td]:grid max-md:[&_tbody_td]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:gap-3',
  'max-md:[&_tbody_td]:w-full max-md:[&_tbody_td]:border-0 max-md:[&_tbody_td]:p-3',
  'max-md:[&_tbody_td::before]:content-[attr(data-mobile-label)] max-md:[&_tbody_td::before]:text-text-secondary',
  'max-md:[&_tbody_td::before]:text-xs max-md:[&_tbody_td::before]:font-semibold max-md:[&_tbody_td::before]:uppercase',
].join(' ');

/**
 * @description Renders churn reason donut visualization, summary totals, and responsive cancellation records table.
 * @dependencies Uses dynamic ApexCharts with CHART_COLORS, EmptyState, and TableRow.
 * @edge-case Renders dedicated EmptyState when no records match active filters or period.
 */
export function SuperadminAnalyticsReportsCancellationsPanel({
  cancellationsData,
  totalCancelledRevenue,
  avgDaysActive,
  currency = 'INR',
  isFiltered = false,
  onClearFilters,
}: SuperadminAnalyticsReportsCancellationsTabProps) {
  const t = useTranslations('superadmin_analytics_reports');
  const locale = useLocale();
  const { theme } = useSuperadminAnalyticsReportsCancellationsTheme();

  if (cancellationsData.length === 0) {
    return (
      <SuperadminAnalyticsReportsCancellationsEmptyState
        isFiltered={isFiltered}
        onClearFilters={onClearFilters}
      />
    );
  }

  const cancellationsReasonCounts = cancellationsData.reduce<Record<string, number>>((acc, c) => {
    acc[c.reason] = (acc[c.reason] ?? 0) + 1;
    return acc;
  }, {});

  const sortedReasons = Object.entries(cancellationsReasonCounts).sort((a, b) => b[1] - a[1]);
  const topReason = sortedReasons[0]?.[0] ?? '—';

  const cancellationsPieOptions = {
    chart: { type: 'donut' as const, background: 'transparent' },
    colors: [
      CHART_COLORS.DANGER,
      CHART_COLORS.WARNING,
      CHART_COLORS.PRIMARY,
      CHART_COLORS.INFO,
      CHART_COLORS.SUCCESS,
    ],
    labels: Object.keys(cancellationsReasonCounts),
    legend: {
      labels: { colors: CHART_COLORS.TEXT_SECONDARY },
      position: 'bottom' as const,
      itemMargin: { horizontal: 10 },
      markers: { offsetX: -3 },
    },
    theme: { mode: theme },
    tooltip: { theme },
    dataLabels: { style: { colors: [CHART_COLORS.WHITE] } },
  };

  const cancellationsPieSeries = Object.values(cancellationsReasonCounts);

  const headers = [
    t('ui.table_gym'),
    t('ui.table_plan'),
    t('ui.table_left_on'),
    t('ui.table_reason'),
    t('ui.table_lost_monthly_income'),
    t('ui.table_days_active'),
  ] as const;

  const formatInteger = (val: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(val);

  return (
    <div className="space-y-6 min-w-0">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0 bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-card">
          <h2 className="text-section-title font-semibold text-text-primary mb-5">
            {t('ui.reasons_for_leaving_b3adfab9')}
          </h2>
          <div className="h-64 min-w-0">
            <Chart options={cancellationsPieOptions} series={cancellationsPieSeries} type="donut" height="100%" />
          </div>
        </div>

        <div className="min-w-0 bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-card space-y-3">
          <h2 className="text-section-title font-semibold text-text-primary mb-2">
            {t('ui.lost_gyms_summary_d80c18f2')}
          </h2>
          <div className="flex justify-between gap-2 text-sm">
            <span className="text-text-secondary">{t('ui.filtered_lost_gyms_20022ebf')}</span>
            <span className="text-text-primary font-medium tabular-nums">{formatInteger(cancellationsData.length)}</span>
          </div>
          <div className="flex justify-between gap-2 text-sm">
            <span className="text-text-secondary">{t('ui.total_lost_monthly_income_9aacd4a7')}</span>
            <span className="text-danger-text font-medium tabular-nums">
              {SuperadminAnalyticsReportsFormatCurrency(totalCancelledRevenue, currency, locale)}
            </span>
          </div>
          <div className="flex justify-between gap-2 text-sm">
            <span className="text-text-secondary">{t('ui.avg_days_active_before_leaving_e665cb48')}</span>
            <span className="text-text-primary font-medium tabular-nums">
              {formatInteger(avgDaysActive)} {t('ui.days_44fdec47')}
            </span>
          </div>
          <div className="flex justify-between gap-2 text-sm">
            <span className="text-text-secondary">{t('ui.top_reason_for_leaving_9fc1014e')}</span>
            <span className="text-text-primary font-medium text-end">{topReason}</span>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden min-w-0">
        <div className="overflow-x-auto">
          <table className={MOBILE_CARD_TABLE_CLASSES}>
            <thead className="sticky top-0 z-10 bg-floating border-b border-border shadow-card">
              <tr>
                {headers.map((h, index) => (
                  <th
                    key={h}
                    scope="col"
                    className={`px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider text-start ${
                      index === 0 ? 'md:sticky md:start-0 z-10 bg-floating md:border-e border-border' : ''
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {cancellationsData.map((row) => (
                <SuperadminAnalyticsReportsCancellationsTableRow
                  key={row.id}
                  row={row}
                  currency={currency}
                  headers={headers}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default SuperadminAnalyticsReportsCancellationsPanel;
