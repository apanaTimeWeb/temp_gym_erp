// RESPONSIBILITY: Renders ManagerDashboardOverviewMemberGrowthChart's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import dynamic from 'next/dynamic';

import { useLocale, useTranslations } from 'next-intl';
import { useManagerInfrastructureMounted } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureMounted';
import ManagerDashboardOverviewEmptyState from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewEmptyState';

import { useDashboardStatsQuery } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewQueries';
import { useManagerDashboardOverviewUrlState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewUrlState';
import { ManagerDashboardOverviewFormatKpi } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewFormatters';
import type { ManagerDashboardOverviewGrowthChartData } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/manager_dashboard_overview.types';

const Chart = dynamic(() => import('react-apexcharts'), {
  ssr: false,
  loading: () => <div className="h-64 rounded-xl bg-card motion-safe:animate-pulse" aria-hidden="true" />,
});

/** @description Renders Member Growth bar chart via dynamically loaded react-apexcharts with accessible screen-reader data summary. @dependencies Dashboard query/URL hooks, KPI formatter, and EmptyState. @edge-case Renders localized empty state when growth dataset is empty. */
export default function ManagerDashboardOverviewMemberGrowthChart() {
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

  if (!stats?.memberGrowth || stats.memberGrowth.length === 0) {
    return (
      <ManagerDashboardOverviewEmptyState
        title={t('COPY_MEMBER_GROWTH')}
        message={t('COPY_NO_MEMBER_GROWTH_DATA_AVAILABLE')}
        actionLabel={t('COPY_SHOW_THIS_MONTH')}
        onAction={() => setRange('this_month')}
      />
    );
  }

  const options = {
    chart: { background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
    colors: ['var(--chart-info)'],
    grid: { borderColor: 'var(--chart-grid)', strokeDashArray: 4 },
    tooltip: { theme: tooltipTheme },
    xaxis: {
      categories: stats.memberGrowth.map((d: ManagerDashboardOverviewGrowthChartData) => d.month),
      labels: { style: { colors: 'var(--text-secondary)', fontSize: 'var(--font-size-table-header)' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { labels: { style: { colors: 'var(--text-secondary)', fontSize: 'var(--font-size-table-header)' }, formatter: (v: number) => ManagerDashboardOverviewFormatKpi(v, locale) } },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '50%' } },
    dataLabels: { enabled: false },
  };

  return (
    <div className="relative overflow-hidden min-w-0 bg-card rounded-2xl shadow-card border border-border p-4 sm:p-5 flex flex-col h-full min-h-72">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-success via-info to-primary" />
      <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-border">
        <h2 className="text-base font-bold text-text-primary">{t('COPY_MEMBER_GROWTH')}</h2>
      </div>
      <p className="sr-only">{t('COPY_MEMBER_GROWTH')}: {stats.memberGrowth.map((item) => `${item.month}: ${item.count}`).join(', ')}</p>
      <div className="min-w-0 flex-1 w-full h-56" role="img" aria-label={t('COPY_MEMBER_GROWTH')}>
        <Chart
          type="bar"
          height={220}
          options={options}
          series={[{ name: t('TEXT_SERIES_NEW_MEMBERS'), data: stats.memberGrowth.map((d: ManagerDashboardOverviewGrowthChartData) => d.count || 0) }]}
        />
      </div>
    </div>
  );
}
