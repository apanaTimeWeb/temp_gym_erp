// RESPONSIBILITY: Orchestrates analytics dashboard sections with loading, error, and section error boundaries.
'use client';

import { useTranslations } from 'next-intl';

import { SuperadminAnalyticsDashboardKpiGrid } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_dashboard_widgets/SuperadminAnalyticsDashboardKpiGrid';
import { SuperadminAnalyticsDashboardPageHeader } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_dashboard_widgets/SuperadminAnalyticsDashboardPageHeader';
import { SuperadminAnalyticsDashboardSecondaryMetrics } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_dashboard_widgets/SuperadminAnalyticsDashboardSecondaryMetrics';
import { SuperadminAnalyticsDashboardMainErrorState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_states_and_feedback/SuperadminAnalyticsDashboardMainErrorState';
import { SuperadminAnalyticsDashboardMainLoadingState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_states_and_feedback/SuperadminAnalyticsDashboardMainLoadingState';
import { SuperadminAnalyticsDashboardPrimaryCharts } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/SuperadminAnalyticsDashboardPrimaryCharts';
import { SuperadminAnalyticsDashboardSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/SuperadminAnalyticsDashboardSectionErrorBoundary';
import { useSuperadminAnalyticsDashboardPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/hooks/useSuperadminAnalyticsDashboardPage';
import { useSuperadminAnalyticsDashboardViewModel } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/hooks/useSuperadminAnalyticsDashboardViewModel';

/**
 * @description Composes header, KPI grid, dynamic ApexCharts, and secondary metrics with isolated error boundaries.
 * @dependencies Uses analytics query hook, view-model hook, and feature widgets.
 * @edge-case Preserves header date controls across loading and error states.
 */
export default function SuperadminAnalyticsDashboardMain() {
  const t = useTranslations('superadmin_analytics');
  const { metrics, monthlyData, isPending, isError, error, refetch } = useSuperadminAnalyticsDashboardPage();
  const viewModel = useSuperadminAnalyticsDashboardViewModel(metrics, monthlyData);

  if (isPending) {
    return (
      <div className="min-w-0 space-y-6">
        <SuperadminAnalyticsDashboardPageHeader />
        <SuperadminAnalyticsDashboardMainLoadingState />
      </div>
    );
  }

  if (isError || !metrics) {
    return (
      <div className="min-w-0 space-y-6">
        <SuperadminAnalyticsDashboardPageHeader />
        <SuperadminAnalyticsDashboardMainErrorState
          onRetry={() => void refetch()}
          message={error ?? t('ui.action_failed_retry')}
        />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6" data-testid="superadmin_analytics-superadmin-analytics-main-page-ready">
      <SuperadminAnalyticsDashboardPageHeader />
      <SuperadminAnalyticsDashboardSectionErrorBoundary sectionName="kpi_grid">
        <SuperadminAnalyticsDashboardKpiGrid cards={viewModel.kpiCards} />
      </SuperadminAnalyticsDashboardSectionErrorBoundary>
      <SuperadminAnalyticsDashboardSectionErrorBoundary sectionName="primary_charts">
        <SuperadminAnalyticsDashboardPrimaryCharts charts={viewModel.charts} />
      </SuperadminAnalyticsDashboardSectionErrorBoundary>
      <SuperadminAnalyticsDashboardSecondaryMetrics metrics={viewModel.secondaryMetrics} />
    </div>
  );
}
