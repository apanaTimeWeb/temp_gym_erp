// RESPONSIBILITY: Renders ManagerReportsOverviewMembersChart's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import dynamic from 'next/dynamic';

import { useTranslations } from 'next-intl';

import ManagerReportsOverviewEmptyState from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewEmptyState';
import { useManagerReportsOverviewLogic } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewLogic';

/**
 * @description Renders/orchestrates the ManagerReportsOverviewMembersChart user interface for the reports module without owning sibling business logic.
 * @dependencies @/app/frontend_manager/manager_reports_referrals/manager_reports_hooks/useManagerReportsOverviewLogic
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
const CHART_BASE = {
  chart: { background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
  grid: { borderColor: 'var(--chart-grid)', strokeDashArray: 4 },
  tooltip: {},
  xaxis: { labels: { style: { colors: 'var(--text-secondary)', fontSize: '12px' } }, axisBorder: { show: false }, axisTicks: { show: false } },
  yaxis: { labels: { style: { colors: 'var(--text-secondary)', fontSize: '12px' } } },
  legend: { labels: { colors: 'var(--text-secondary)' }, markers: { offsetX: -4 }, itemMargin: { horizontal: 12, vertical: 4 } } };

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false, loading: () => (
  <div className="h-64 rounded-xl bg-card motion-safe:animate-pulse" aria-hidden="true" />
)});

/** @description Renders the ManagerReportsOverviewMembersChart component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (1 documented module/import dependencies).. @edge-case Preserves loading state. */
export function ManagerReportsOverviewMembersChart() {
  const t = useTranslations('MANAGER_REPORTS_OVERVIEW');
  const { summary } = useManagerReportsOverviewLogic();
  const data = summary?.memberChurnData ?? [];
  if (data.length === 0) return <ManagerReportsOverviewEmptyState />;

  const options = {
    ...CHART_BASE,
    chart: { ...CHART_BASE.chart, type: 'line' as const },
    colors: ['var(--chart-success)', 'var(--chart-danger)', 'var(--chart-primary)'],
    stroke: { curve: 'smooth' as const, width: 2 },
    xaxis: { ...CHART_BASE.xaxis, categories: data.map(d => d.month) },
    dataLabels: { enabled: false },
    markers: { size: 4 } };

  return (
    <Chart
      type="line"
      height={300}
      options={options}
      series={[
        { name: t("TEXT_SERIES_NEW_MEMBERS"), data: data.map(d => d.newMembers) },
        { name: t("TEXT_SERIES_LOST_MEMBERS"), data: data.map(d => d.churned) },
        { name: t("TEXT_SERIES_ACTIVE_MEMBERS"), data: data.map(d => d.active) },
      ]}
    />
  );
}
