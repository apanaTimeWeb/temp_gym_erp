'use client';

// DATA FLOW: API revenue metrics + active locale → useSuperadminAnalyticsDashboardKpiViewModel → SuperadminAnalyticsDashboardKpiGrid.
// RESPONSIBILITY: Derives formatted KPI cards and accessible movement semantics without fabrications.

import { ArrowDownRight, DollarSign, TrendingUp, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { SUPERADMIN_ANALYTICS_KPI_DELTA_PERIOD_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/constants/superadmin_analytics_dashboard_kpi.constants';
import { useSuperadminAnalyticsDashboardDateRangeSuffix } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/hooks/useSuperadminAnalyticsDashboardDateRangeSuffix';
import { SuperadminAnalyticsFormatCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/utils/SuperadminAnalyticsDashboardFormatCurrency';
import { formatPercent1dp } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/utils/SuperadminAnalyticsDashboardFormatters';

import type { RevenueMetrics } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard.types';
import type { SuperadminAnalyticsKpiCardViewModel } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard_kpi_view_model.types';

function resolveDeltaTone(value: number, higherIsBetter: boolean): 'neutral' | 'success' | 'danger' {
  if (value === 0) return 'neutral';
  return (value > 0) === higherIsBetter ? 'success' : 'danger';
}

/**
 * @description Converts validated analytics metrics into localized KPI card view models.
 * @dependencies Uses currency and 1-decimal percentage formatters plus active date range suffix.
 * @edge-case Renders en-dash when currency is missing/masked and avoids optimistic delta assumptions.
 */
export function useSuperadminAnalyticsDashboardKpiViewModel(
  metrics: RevenueMetrics | null,
): SuperadminAnalyticsKpiCardViewModel[] {
  const t = useTranslations('superadmin_analytics');
  const locale = useLocale();
  const dateSuffix = useSuperadminAnalyticsDashboardDateRangeSuffix();
  if (!metrics) return [];

  const currency = metrics.currency;
  const formatMoney = (amountMinor: number) =>
    currency ? SuperadminAnalyticsFormatCurrency(amountMinor, currency, locale) : '—';
  const metricDelta = (
    value: number | undefined,
    periodKey: (typeof SUPERADMIN_ANALYTICS_KPI_DELTA_PERIOD_KEYS)[number],
  ): string | undefined =>
    value === undefined ? undefined : `${value > 0 ? '+' : ''}${value}% ${t(periodKey)}`;
  const trend = (value: number | undefined, higherIsBetter: boolean) =>
    value === undefined
      ? {}
      : {
          deltaDirection: value >= 0 ? ('up' as const) : ('down' as const),
          deltaTone: resolveDeltaTone(value, higherIsBetter),
        };
  const cancellationTrend = trend(metrics.cancellationDeltaPercent, false);

  return [
    {
      key: 'mrr',
      label: `${t('ui.monthly_income')} ${dateSuffix}`.trim(),
      value: formatMoney(metrics.mrr),
      delta: metricDelta(metrics.mrrDeltaPercent, 'ui.from_last_month'),
      ...trend(metrics.mrrDeltaPercent, true),
      icon: DollarSign,
      iconBgClass: 'bg-success-bg',
      iconColorClass: 'text-success-text',
    },
    {
      key: 'arr',
      label: `${t('ui.arr')} ${dateSuffix}`.trim(),
      value: formatMoney(metrics.arr),
      delta: metricDelta(metrics.arrDeltaPercent, 'ui.from_last_year'),
      ...trend(metrics.arrDeltaPercent, true),
      icon: TrendingUp,
      iconBgClass: 'bg-primary-subtle',
      iconColorClass: 'text-primary-text',
    },
    {
      key: 'cancellation',
      label: `${t('ui.members_lost_percent')} ${dateSuffix}`.trim(),
      value: formatPercent1dp(metrics.cancellationRate),
      delta:
        metrics.cancellationDeltaPercent === undefined
          ? t('ui.target_less_than_two_percent')
          : metricDelta(metrics.cancellationDeltaPercent, 'ui.vs_last_month'),
      ...cancellationTrend,
      ...(metrics.cancellationDeltaPercent === undefined
        ? { deltaTone: metrics.cancellationRate < 2 ? ('success' as const) : ('danger' as const) }
        : {}),
      icon: ArrowDownRight,
      iconBgClass: 'bg-danger-bg',
      iconColorClass: 'text-danger-text',
    },
    {
      key: 'gyms',
      label: `${t('ui.active_gyms')} ${dateSuffix}`.trim(),
      value: new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(metrics.activeTenants),
      icon: Users,
      iconBgClass: 'bg-warning-bg',
      iconColorClass: 'text-warning-text',
    },
    {
      key: 'arpu',
      label: `${t('ui.avg_income_per_gym')} ${dateSuffix}`.trim(),
      value: formatMoney(metrics.arpu),
      delta: t('ui.avg_revenue_per_gym'),
      icon: DollarSign,
      iconBgClass: 'bg-primary-subtle',
      iconColorClass: 'text-primary-text',
    },
  ];
}
