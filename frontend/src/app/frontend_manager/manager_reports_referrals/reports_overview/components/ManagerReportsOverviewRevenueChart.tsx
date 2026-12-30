// RESPONSIBILITY: Renders ManagerReportsOverviewRevenueChart's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import dynamic from 'next/dynamic';

import { useLocale, useTranslations } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import ManagerReportsOverviewEmptyState from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewEmptyState';
import { useManagerReportsOverviewLogic } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewLogic';
import { ManagerReportsOverviewFormatCurrency } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewFormatters';

function resolveCurrencyDivisor(currencyCode: string): number {
  const digits = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currencyCode.toUpperCase(),
  }).resolvedOptions().maximumFractionDigits ?? 2;
  return 10 ** digits;
}

/**
 * @description Renders/orchestrates the ManagerReportsOverviewRevenueChart user interface for the reports module without owning sibling business logic.
 * @dependencies @/app/frontend_manager/manager_reports_referrals/manager_reports_hooks/useManagerReportsOverviewLogic
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
const CHART_BASE = {
  chart: { background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
  grid: { borderColor: 'var(--chart-grid)', strokeDashArray: 4 },
  xaxis: { labels: { style: { colors: 'var(--text-secondary)', fontSize: '12px' } }, axisBorder: { show: false }, axisTicks: { show: false } },
  legend: { labels: { colors: 'var(--text-secondary)' }, markers: { offsetX: -4 }, itemMargin: { horizontal: 12, vertical: 4 } },
};

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false, loading: () => (
  <div className="h-64 rounded-xl bg-card motion-safe:animate-pulse" aria-hidden="true" />
)});

/** @description Renders the ManagerReportsOverviewRevenueChart component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (1 documented module/import dependencies).. @edge-case Preserves loading state. */
export function ManagerReportsOverviewRevenueChart() {
  const t = useTranslations('MANAGER_REPORTS_OVERVIEW');
  const locale = useLocale();
  const { summary } = useManagerReportsOverviewLogic();
  const data = summary?.revenueData ?? [];
  if (data.length === 0) return <ManagerReportsOverviewEmptyState />;

  const currencyCode = ManagerEnvConfig.currencyCode;
  const divisor = resolveCurrencyDivisor(currencyCode);
  const compactAxis = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });

  const options = {
    ...CHART_BASE,
    chart: { ...CHART_BASE.chart, type: 'bar' as const, stacked: false },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } },
    colors: ['var(--chart-primary)', 'var(--chart-danger)', 'var(--chart-success)'],
    xaxis: { ...CHART_BASE.xaxis, categories: data.map(d => d.month) },
    yaxis: {
      labels: {
        style: { colors: 'var(--text-secondary)', fontSize: '12px' },
        formatter: (value: number) => compactAxis.format(value),
      },
    },
    tooltip: {
      y: {
        formatter: (value: number) => ManagerReportsOverviewFormatCurrency(Math.round(value * divisor), currencyCode, locale),
      },
    },
    dataLabels: { enabled: false },
  };

  return (
    <Chart
      type="bar"
      height={300}
      options={options}
      series={[
        { name: t('COPY_REVENUE'),  data: data.map(d => d.revenue / divisor)  },
        { name: t('COPY_EXPENSES'), data: data.map(d => d.expenses / divisor) },
        { name: t('COPY_PROFIT'),   data: data.map(d => d.profit / divisor)   },
      ]}
    />
  );
}
