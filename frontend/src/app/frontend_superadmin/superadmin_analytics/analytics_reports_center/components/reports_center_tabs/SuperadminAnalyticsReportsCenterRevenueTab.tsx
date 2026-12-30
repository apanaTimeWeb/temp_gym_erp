// RESPONSIBILITY: Renders Revenue ApexCharts visualization, responsive mobile cards, and accessible desktop breakdown table.
'use client';
import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

import { CHART_COLORS } from '@/components/ui/ChartConstants';
import { displayValue } from '@/lib/display_value';

import { SuperadminAnalyticsReportsCenterEmptyState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/reports_center_tabs/SuperadminAnalyticsReportsCenterEmptyState';
import { SuperadminAnalyticsReportsCenterRevenueRow } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/reports_center_tabs/SuperadminAnalyticsReportsCenterRevenueRow';
import { useSuperadminAnalyticsReportsCenterTheme } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/hooks/useSuperadminAnalyticsReportsCenterTheme';
import { formatCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterFormatCurrency';
import { formatKPI, formatNumber } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterNumberFormatter';

import type { SuperadminAnalyticsReportsRevenueTabProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/types/superadmin_analytics_reports_center_tab.types';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

/**
 * Renders monthly MRR vs lost income trend chart and period breakdown in mobile card and desktop table layouts.
 */
export function SuperadminAnalyticsReportsCenterRevenueTab({
  revenueData,
  currency = 'INR',
}: SuperadminAnalyticsReportsRevenueTabProps) {
  const t = useTranslations('superadmin_analytics_reports');
  const locale = useLocale();
  const { theme } = useSuperadminAnalyticsReportsCenterTheme();

  if (revenueData.length === 0) {
    return <SuperadminAnalyticsReportsCenterEmptyState />;
  }

  const currencyCode = currency.trim().toUpperCase();
  const fractionDigits = (() => {
    if (!/^[A-Z]{3}$/.test(currencyCode)) return 2;
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode }).resolvedOptions().maximumFractionDigits ?? 2;
    } catch {
      return 2;
    }
  })();
  const minorDivisor = 10 ** fractionDigits;

  const revenueChartOptions = {
    chart: { type: 'area' as const, toolbar: { show: false }, background: 'transparent' },
    colors: [CHART_COLORS.PRIMARY, CHART_COLORS.DANGER],
    fill: {
      type: 'gradient',
      gradient: { shadeIntensity: 1, opacityFrom: 0.3, opacityTo: 0.02, stops: [0, 90, 100] },
    },
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth' as const, width: 2 },
    markers: { size: revenueData.length === 1 ? 5 : 3, strokeWidth: 2, hover: { size: 6 } },
    xaxis: {
      categories: revenueData.map((row) => row.month),
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: { style: { colors: CHART_COLORS.TEXT_SECONDARY } },
    },
    yaxis: {
      labels: {
        style: { colors: CHART_COLORS.TEXT_SECONDARY },
        formatter: (value: number) => formatKPI(value, locale),
      },
    },
    grid: { borderColor: CHART_COLORS.BORDER, strokeDashArray: 4 },
    legend: {
      labels: { colors: CHART_COLORS.TEXT_SECONDARY },
      position: 'top' as const,
      horizontalAlign: 'left' as const,
      itemMargin: { horizontal: 12 },
      markers: { offsetX: -4 },
    },
    theme: { mode: theme },
    tooltip: {
      theme,
      y: {
        formatter: (value: number) => formatCurrency(Math.round(value * minorDivisor), currency, locale),
      },
    },
  };

  const revenueChartSeries = [
    { name: t('ui.table_monthly_income'), data: revenueData.map((row) => row.mrr / minorDivisor) },
    { name: t('ui.lost_income_4be3f735'), data: revenueData.map((row) => row.cancelledRevenue / minorDivisor) },
  ];

  const headers = [
    t('ui.table_month'),
    t('ui.table_monthly_income'),
    t('ui.table_new_revenue'),
    t('ui.table_lost_income'),
    t('ui.table_net_revenue'),
    t('ui.table_gyms'),
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <h2 className="mb-5 text-base font-semibold text-text-primary">
          {t('ui.monthly_income_vs_lost_income_66e9d339')}
        </h2>
        <div className="h-64 sm:h-72 w-full">
          <Chart options={revenueChartOptions} series={revenueChartSeries} type="area" height="100%" />
        </div>
      </section>

      <div className="space-y-3 md:hidden">
        {revenueData.map((row) => (
          <article
            key={row.month}
            className="rounded-2xl border border-border bg-card p-4 shadow-card space-y-3"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
              <h3 className="text-sm font-semibold text-text-primary">{displayValue(row.month)}</h3>
              <span className="text-xs font-medium text-text-secondary tabular-nums">
                {t('ui.table_gyms')}: {formatNumber(row.tenantCount, locale)}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-text-secondary">{t('ui.table_monthly_income')}</dt>
                <dd className="mt-0.5 font-semibold text-text-primary tabular-nums">
                  {formatCurrency(row.mrr, currency, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">{t('ui.table_net_revenue')}</dt>
                <dd className="mt-0.5 font-semibold text-text-primary tabular-nums">
                  {formatCurrency(row.netRevenue, currency, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">{t('ui.table_new_revenue')}</dt>
                <dd className="mt-0.5 font-medium text-success-text tabular-nums">
                  {t('ui.text_26b17225')}
                  {formatCurrency(row.newRevenue, currency, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">{t('ui.table_lost_income')}</dt>
                <dd className="mt-0.5 font-medium text-danger-text tabular-nums">
                  {t('ui.text_336d5ebc')}
                  {formatCurrency(row.cancelledRevenue, currency, locale)}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-card md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start text-sm">
            <caption className="sr-only">{t('ui.reports_center_table_caption')}</caption>
            <thead>
              <tr className="border-b border-border bg-surface-subtle">
                {headers.map((header, index) => (
                  <th
                    key={header}
                    scope="col"
                    className={`px-4 py-3 text-start text-xs font-bold uppercase tracking-wider text-text-secondary ${
                      index === 0 ? 'sticky start-0 z-10 border-e border-border bg-surface-subtle' : ''
                    }`}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {revenueData.map((row) => (
                <SuperadminAnalyticsReportsCenterRevenueRow
                  key={row.month}
                  row={row}
                  currency={currency}
                  locale={locale}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default SuperadminAnalyticsReportsCenterRevenueTab;
