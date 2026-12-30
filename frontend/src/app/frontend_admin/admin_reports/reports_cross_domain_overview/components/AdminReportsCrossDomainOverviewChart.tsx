"use client";
// RESPONSIBILITY: Renders the multi-month interactive visual comparison chart via dynamic ApexCharts.
// DATA FLOW: monthlyTrends + activeChartTab → AdminReportsCrossDomainOverviewChart → ApexCharts canvas.

import dynamic from 'next/dynamic';
import { useLocale, useTranslations } from 'next-intl';
import { useAdminReportsCrossDomainOverviewChartMode } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/hooks/useAdminReportsCrossDomainOverviewChartMode';
import { ADMIN_REPORTS_CHART_THEME } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/utils/AdminReportsCrossDomainOverviewChartTheme';
import {
  formatAdminReportsCompactCurrency,
  formatAdminReportsCount,
} from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/utils/AdminReportsCrossDomainOverviewFormatters';
import type {
  AdminReportsMonthlyTrend,
  AdminReportsOverviewChartTab,
} from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/types/AdminReportsCrossDomainOverviewTypes';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

interface AdminReportsCrossDomainOverviewChartProps {
  readonly activeChartTab: AdminReportsOverviewChartTab;
  readonly currencyCode: string;
  readonly monthlyTrends: readonly AdminReportsMonthlyTrend[];
}

/** Lazy-loaded ApexCharts bar comparison across financial, attendance, and member growth views. */
export default function AdminReportsCrossDomainOverviewChart({
  activeChartTab,
  currencyCode,
  monthlyTrends,
}: AdminReportsCrossDomainOverviewChartProps) {
  const t = useTranslations('reports_cross_domain_overview');
  const locale = useLocale();
  const chartMode = useAdminReportsCrossDomainOverviewChartMode();

  const categories = monthlyTrends.map((item) => item.month);

  const headerTitle =
    activeChartTab === 'financial'
      ? t('chart.financialTitle')
      : activeChartTab === 'attendance'
        ? t('chart.attendanceTitle')
        : t('chart.growthTitle');

  const headerSubtitle =
    activeChartTab === 'financial'
      ? t('chart.financialSubtitle')
      : activeChartTab === 'attendance'
        ? t('chart.attendanceSubtitle')
        : t('chart.growthSubtitle');

  const series =
    activeChartTab === 'financial'
      ? [
          { name: t('chart.seriesRevenue'), data: monthlyTrends.map((item) => Math.round(item.revenueMinor / 100)) },
          { name: t('chart.seriesExpenses'), data: monthlyTrends.map((item) => Math.round(item.expensesMinor / 100)) },
          { name: t('chart.seriesProfit'), data: monthlyTrends.map((item) => Math.round(item.profitMinor / 100)) },
        ]
      : activeChartTab === 'attendance'
        ? [{ name: t('chart.seriesCheckIns'), data: monthlyTrends.map((item) => item.checkIns) }]
        : [
            { name: t('chart.seriesNewEnrolls'), data: monthlyTrends.map((item) => item.newMembers) },
            { name: t('chart.seriesNetGrowth'), data: monthlyTrends.map((item) => item.netGrowth) },
          ];

  const colors =
    activeChartTab === 'financial'
      ? [ADMIN_REPORTS_CHART_THEME.success, ADMIN_REPORTS_CHART_THEME.danger, ADMIN_REPORTS_CHART_THEME.primary]
      : activeChartTab === 'attendance'
        ? [ADMIN_REPORTS_CHART_THEME.info]
        : [ADMIN_REPORTS_CHART_THEME.primary, ADMIN_REPORTS_CHART_THEME.success];

  const formatMetric = (value: number): string =>
    activeChartTab === 'financial'
      ? formatAdminReportsCompactCurrency(value * 100, currencyCode, locale)
      : formatAdminReportsCount(value, locale);

  const options: ApexCharts.ApexOptions = {
    theme: { mode: chartMode },
    chart: {
      type: 'bar',
      background: ADMIN_REPORTS_CHART_THEME.transparent,
      toolbar: { show: false },
      animations: { enabled: false },
    },
    plotOptions: {
      bar: { borderRadius: 6, columnWidth: '58%' },
    },
    dataLabels: { enabled: false },
    legend: {
      position: 'top',
      labels: { colors: ADMIN_REPORTS_CHART_THEME.textSecondary },
      markers: { offsetX: -4 },
      itemMargin: { horizontal: 10 },
    },
    xaxis: {
      categories,
      labels: { style: { colors: ADMIN_REPORTS_CHART_THEME.textSecondary } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: ADMIN_REPORTS_CHART_THEME.textSecondary },
        formatter: (value: number) => formatMetric(value),
      },
    },
    grid: {
      borderColor: ADMIN_REPORTS_CHART_THEME.grid,
      strokeDashArray: 4,
    },
    colors,
    tooltip: {
      theme: chartMode,
      y: {
        formatter: (value: number) => formatMetric(value),
      },
    },
  };

  return (
    <div className="rounded-xl border border-border bg-surface-highlight p-4 sm:p-5 space-y-4" data-testid="admin_reports_cross_domain_overview-chart">
      <div>
        <p className="text-sm font-bold text-text-primary">{headerTitle}</p>
        <p className="text-xs text-secondary">{headerSubtitle}</p>
      </div>
      {monthlyTrends.length === 0 ? (
        <div className="flex min-h-56 items-center justify-center text-sm text-secondary" role="status">
          {t('chart.emptyChart')}
        </div>
      ) : (
        <ReactApexChart options={options} series={series} type="bar" height={240} />
      )}
    </div>
  );
}
