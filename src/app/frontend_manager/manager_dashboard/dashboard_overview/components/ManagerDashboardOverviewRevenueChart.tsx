// RESPONSIBILITY: Renders ManagerDashboardOverviewRevenueChart's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import dynamic from 'next/dynamic';

import { useTranslations, useLocale } from 'next-intl';
import { useManagerInfrastructureMounted } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureMounted';
import ManagerDashboardOverviewEmptyState from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewEmptyState';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';

import { useDashboardStatsQuery } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewQueries';
import { useManagerDashboardOverviewUrlState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewUrlState';
import { ManagerDashboardOverviewFormatCurrency, ManagerDashboardOverviewFormatKpi } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewFormatters';
import type { ManagerDashboardOverviewRevenueChartData } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/manager_dashboard_overview.types';

const Chart = dynamic(() => import('react-apexcharts'), {
  ssr: false,
  loading: () => <div className="h-64 rounded-xl bg-card motion-safe:animate-pulse" aria-hidden="true" />,
});

/** @description Renders Revenue Trends area chart via dynamically loaded react-apexcharts with semantic CSS chart tokens. @dependencies Dashboard query/URL hooks, ManagerEnvConfig, currency/KPI formatters, and EmptyState. @edge-case Renders localized empty state with reset action when chart series is empty. */
export default function ManagerDashboardOverviewRevenueChart() {
  const t = useTranslations('MANAGER_DASHBOARD');
  const locale = useLocale();
  const mounted = useManagerInfrastructureMounted();
  const tooltipTheme: 'dark' | 'light' = mounted && typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light';

  const { range, startDate, endDate, setRange } = useManagerDashboardOverviewUrlState();
  const { data: stats } = useDashboardStatsQuery({
    range,
    ...(range === 'custom' && startDate ? { startDate } : {}),
    ...(range === 'custom' && endDate ? { endDate } : {}),
  });

  if (!stats?.revenueChart || stats.revenueChart.length === 0) {
    return (
      <ManagerDashboardOverviewEmptyState
        title={t('COPY_REVENUE_TRENDS')}
        message={t('COPY_NO_REVENUE_DATA_AVAILABLE')}
        actionLabel={t('COPY_SHOW_THIS_MONTH')}
        onAction={() => setRange('this_month')}
      />
    );
  }

  const options = {
    chart: { background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
    colors: ['var(--chart-success)'],
    stroke: { curve: 'smooth' as const, width: 3 },
    fill: { type: 'solid', opacity: 0.22 },
    grid: { borderColor: 'var(--chart-grid)', strokeDashArray: 4 },
    tooltip: { theme: tooltipTheme, y: { formatter: (v: number) => ManagerDashboardOverviewFormatCurrency(v, ManagerEnvConfig.currencyCode, locale) } },
    xaxis: {
      categories: stats.revenueChart.map((d: ManagerDashboardOverviewRevenueChartData) => d.month),
      labels: { style: { colors: 'var(--text-secondary)', fontSize: 'var(--font-size-table-header)' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { labels: { style: { colors: 'var(--text-secondary)', fontSize: 'var(--font-size-table-header)' }, formatter: (v: number) => ManagerDashboardOverviewFormatKpi(v, locale) } },
    dataLabels: { enabled: false },
  };

  return (
    <div className="relative overflow-hidden min-w-0 bg-card rounded-2xl shadow-card border border-border p-4 sm:p-5 flex flex-col h-full min-h-72">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-info via-success to-primary" />
      <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-border">
        <h2 className="text-base font-bold text-text-primary">{t('COPY_REVENUE_TRENDS')}</h2>
      </div>
      <p className="sr-only">{t('COPY_REVENUE_TRENDS')}: {stats.revenueChart.map((item) => `${item.month}: ${item.revenue}`).join(', ')}</p>
      <div className="min-w-0 flex-1 w-full h-56" role="img" aria-label={t('COPY_REVENUE_TRENDS')}>
        <Chart
          type="area"
          height={220}
          options={options}
          series={[{ name: t('COPY_REVENUE'), data: stats.revenueChart.map((d: ManagerDashboardOverviewRevenueChartData) => d.revenue || 0) }]}
        />
      </div>
    </div>
  );
}
