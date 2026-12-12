// RESPONSIBILITY: Renders the revenue and gym-growth charts on semantic card surfaces.
'use client';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

import { SuperadminAnalyticsDashboardChartEmptyState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_states_and_feedback/SuperadminAnalyticsDashboardChartEmptyState';

import type { SuperadminAnalyticsPrimaryChartsProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard_primary_charts.types';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

/**
 * @description Renders both analytics charts and their empty states.
 * @dependencies Receives prepared ApexCharts options and series; ApexCharts loads client-side only.
 * @edge-case Empty series render the localized empty state instead of an empty canvas.
 */
export function SuperadminAnalyticsDashboardPrimaryCharts({ charts }: SuperadminAnalyticsPrimaryChartsProps) {
  const t = useTranslations('superadmin_analytics');
  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-2" aria-label={t('ui.analytics_charts')}>
      <article className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="mb-5 text-base font-bold text-text-primary">{t('ui.monthly_income_growth_trend_f50c47f')}</h2>
        {charts.mrrAreaSeries[0]?.data.length ? <div className="h-72 min-w-0"><Chart options={charts.mrrAreaOptions} series={charts.mrrAreaSeries} type="area" height="100%" /></div> : <SuperadminAnalyticsDashboardChartEmptyState />}
      </article>
      <article className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="mb-5 text-base font-bold text-text-primary">{t('ui.gym_growth_vs_members_lost_a78d866')}</h2>
        {charts.tenantBarSeries[0]?.data.length ? <div className="h-72 min-w-0"><Chart options={charts.tenantBarOptions} series={charts.tenantBarSeries} type="bar" height="100%" /></div> : <SuperadminAnalyticsDashboardChartEmptyState />}
      </article>
    </section>
  );
}
