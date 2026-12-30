"use client";
// RESPONSIBILITY: Renders ManagerReportsOverviewExpensesChart's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
import dynamic from 'next/dynamic';
import { useLocale } from 'next-intl';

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
 * @description Renders/orchestrates the ManagerReportsOverviewExpensesChart user interface for the reports module without owning sibling business logic.
 * @dependencies @/app/frontend_manager/manager_reports_referrals/manager_reports_hooks/useManagerReportsOverviewLogic
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
const CHART_BASE = {
  chart: { background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
  grid: { borderColor: 'var(--chart-grid)', strokeDashArray: 4 },
  xaxis: { labels: { style: { colors: 'var(--text-secondary)', fontSize: '12px' } }, axisBorder: { show: false }, axisTicks: { show: false } },
  yaxis: { labels: { style: { colors: 'var(--text-secondary)', fontSize: '12px' } } },
  legend: { labels: { colors: 'var(--text-secondary)' } },
};

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false, loading: () => (
  <div className="h-64 rounded-xl bg-card motion-safe:animate-pulse" aria-hidden="true" />
)});

/** @description Renders the ManagerReportsOverviewExpensesChart component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (1 documented module/import dependencies).. @edge-case Preserves loading state. */
export function ManagerReportsOverviewExpensesChart() {
  const locale = useLocale();
  const { summary } = useManagerReportsOverviewLogic();
  const data = summary?.expenseBreakdown ?? [];
  if (data.length === 0) return <ManagerReportsOverviewEmptyState />;

  const currencyCode = ManagerEnvConfig.currencyCode;
  const divisor = resolveCurrencyDivisor(currencyCode);

  const options = {
    ...CHART_BASE,
    chart: { ...CHART_BASE.chart, type: 'donut' as const },
    colors: ['var(--chart-danger)', 'var(--chart-warning)', 'var(--chart-info)', 'var(--chart-primary)', 'var(--chart-success)', 'var(--chart-secondary)'],
    labels: data.map(d => d.category),
    legend: { position: 'bottom' as const, labels: { colors: 'var(--text-secondary)' }, markers: { offsetX: -4 }, itemMargin: { horizontal: 12, vertical: 4 } },
    dataLabels: { style: { fontSize: '12px' } },
    tooltip: {
      y: {
        formatter: (value: number) => ManagerReportsOverviewFormatCurrency(Math.round(value * divisor), currencyCode, locale),
      },
    },
    plotOptions: { pie: { donut: { size: '65%' } } },
  };

  return (
    <Chart
      type="donut"
      height={320}
      options={options}
      series={data.map(d => d.amount / divisor)}
    />
  );
}
