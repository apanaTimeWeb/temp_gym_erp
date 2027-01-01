// RESPONSIBILITY: Renders dynamically imported ApexCharts area & bar charts with empty-state fallbacks.
'use client';

import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

import { SuperadminAnalyticsDashboardChartEmptyState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_states_and_feedback/SuperadminAnalyticsDashboardChartEmptyState';

import type { SuperadminAnalyticsPrimaryChartsProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard_primary_charts.types';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

/**
 * @description Renders monthly income area chart and gym growth vs churn bar chart on semantic cards.
 * @dependencies Uses next/dynamic for react-apexcharts and localized chart empty state.
 * @edge-case Renders accessible empty state when monthly series array is empty.
 */
export function SuperadminAnalyticsDashboardPrimaryCharts({ charts }: SuperadminAnalyticsPrimaryChartsProps) {
  const t = useTranslations('superadmin_analytics');
  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-2" aria-label={t('ui.analytics_charts')}>
      <article className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="mb-5 text-section-title font-semibold text-text-primary">
          {t('ui.monthly_income_growth_trend_f50c47f')}
        </h2>
        {charts.mrrAreaSeries[0]?.data.length ? (
          <div className="h-72 min-w-0">
            <Chart options={charts.mrrAreaOptions} series={charts.mrrAreaSeries} type="area" height="100%" />
          </div>
        ) : (
          <SuperadminAnalyticsDashboardChartEmptyState />
        )}
      </article>
      <article className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="mb-5 text-section-title font-semibold text-text-primary">
          {t('ui.gym_growth_vs_members_lost_a78d866')}
        </h2>
        {charts.tenantBarSeries[0]?.data.length ? (
          <div className="h-72 min-w-0">
            <Chart options={charts.tenantBarOptions} series={charts.tenantBarSeries} type="bar" height="100%" />
          </div>
        ) : (
          <SuperadminAnalyticsDashboardChartEmptyState />
        )}
      </article>
    </section>
  );
}
