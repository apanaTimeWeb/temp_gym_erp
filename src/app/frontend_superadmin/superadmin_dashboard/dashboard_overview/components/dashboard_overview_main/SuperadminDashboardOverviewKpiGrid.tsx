// RESPONSIBILITY: Renders/orchestrates SuperadminDashboardOverviewKpiGrid within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: Renders the Dashboard KPI cards as navigable semantic cards. No API calls.

import { AlertCircle, CreditCard, Building2, Activity, Users, DollarSign, Clock, CheckCircle2 } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';

import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import { useSuperadminDashboardOverviewDateRangeSuffix } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/hooks/useSuperadminDashboardOverviewDateRangeSuffix';
import { SuperadminDashboardFormatCurrency } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/utils/SuperadminDashboardOverviewFormatCurrency';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/utils/SuperadminDashboardOverviewFormatters';

import type { SuperadminDashboardKpiGridProps } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/superadmin_dashboard_overview.types';

const KPI_ACCENTS = {
  success: { badge: 'bg-success-bg text-success-text', hoverBorder: 'hover:border-success' },
  primary: { badge: 'bg-primary-subtle text-primary-text', hoverBorder: 'hover:border-border-focus' },
  purple: { badge: 'bg-purple-bg text-purple-text', hoverBorder: 'hover:border-purple-text' },
  warning: { badge: 'bg-warning-bg text-warning-text', hoverBorder: 'hover:border-warning' },
  danger: { badge: 'bg-danger-bg text-danger-text', hoverBorder: 'hover:border-danger' },
} as const;

type SuperadminDashboardKpiTone = keyof typeof KPI_ACCENTS;

function resolveKpiAccent(tone: string) {
  return KPI_ACCENTS[tone as SuperadminDashboardKpiTone] ?? KPI_ACCENTS.primary;
}

/**
 * @description Renders the Dashboard KPI cards. No API calls.
 * @dependencies Consumes feature-local state/data through its declared props and hooks; it does not own unrelated business state.
 */
export function SuperadminDashboardOverviewKpiGrid({ metrics, revenueChartData, timeMultiplier, mrrLabel }: SuperadminDashboardKpiGridProps) {
  const locale = useLocale();
  const t = useTranslations('superadmin_dashboard');

  const dateSuffix = useSuperadminDashboardOverviewDateRangeSuffix();
  const lastTwoMonths = revenueChartData.length >= 2 ? revenueChartData.slice(-2) : [];
  const previousMonth = lastTwoMonths[0];
  const currentMonth = lastTwoMonths[1];
  const mrrTrendNum = previousMonth && currentMonth && previousMonth.mrr > 0
    ? Math.round(((currentMonth.mrr - previousMonth.mrr) / previousMonth.mrr) * 100)
    : 0;
  const mrrTrendStr = mrrTrendNum ? `${mrrTrendNum > 0 ? '+' : ''}${mrrTrendNum}% ${t('ui.vs_last_month')}` : undefined;
  const healthScore = metrics.platformHealthScore;
  const healthDisplay = healthScore !== undefined ? `${healthScore}${t('ui.100_36d3d20a')}` : '—';
  const trialGymsHref = `${SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.GYMS_DIRECTORY}?planId=trial`;

  const kpiCards = [
    {
      id: 'monthly-recurring-revenue',
      label: mrrLabel + dateSuffix,
      value: SuperadminDashboardFormatCurrency(Math.round((metrics.monthlyRecurringRevenue || 0) * timeMultiplier), metrics.currency, locale),
      trend: metrics.mrrDeltaPercent !== undefined
        ? `${metrics.mrrDeltaPercent > 0 ? '+' : ''}${metrics.mrrDeltaPercent}% ${t('ui.vs_last_month')}`
        : mrrTrendStr,
      trendUp: metrics.mrrDeltaPercent !== undefined ? metrics.mrrDeltaPercent >= 0 : mrrTrendNum >= 0,
      icon: CreditCard,
      tone: 'success',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.BILLING_INVOICES,
    },
    {
      id: 'total-gyms',
      label: t('ui.kpi_total_gyms'),
      value: formatNumber(metrics.totalGyms),
      trend: undefined,
      trendUp: true,
      icon: Building2,
      tone: 'primary',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.GYMS_DIRECTORY,
    },
    {
      id: 'active-gyms',
      label: t('ui.kpi_active_gyms'),
      value: formatNumber(metrics.activeGyms),
      trend: undefined,
      trendUp: true,
      icon: Activity,
      tone: 'primary',
      href: `${SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.GYMS_DIRECTORY}?status=ACTIVE`,
    },
    {
      id: 'total-end-users',
      label: t('ui.kpi_total_end_users'),
      value: formatNumber(metrics.totalEndUsers || 0),
      trend: undefined,
      trendUp: true,
      icon: Users,
      tone: 'purple',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.ANALYTICS_DASHBOARD,
    },
    {
      id: 'average-income-per-gym',
      label: t('ui.kpi_avg_income_per_gym'),
      value: SuperadminDashboardFormatCurrency(metrics.arpu || 0, metrics.currency, locale),
      trend: undefined,
      trendUp: true,
      icon: DollarSign,
      tone: 'success',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.ANALYTICS_DASHBOARD,
    },
    {
      id: 'trial-gyms',
      label: t('ui.kpi_trial_gyms'),
      value: formatNumber(metrics.trialGyms || 0),
      trend: undefined,
      trendUp: true,
      icon: Clock,
      tone: 'warning',
      href: trialGymsHref,
    },
    {
      id: 'overdue-invoices',
      label: t('ui.kpi_overdue_invoices'),
      value: formatNumber(metrics.overdueInvoicesCount || 0),
      trend: undefined,
      trendUp: false,
      icon: AlertCircle,
      tone: 'danger',
      href: `${SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.BILLING_INVOICES}?status=OVERDUE`,
    },
    {
      id: 'pending-revenue',
      label: t('ui.kpi_pending_revenue'),
      value: SuperadminDashboardFormatCurrency(metrics.pendingRevenue || 0, metrics.currency, locale),
      trend: undefined,
      trendUp: true,
      icon: CreditCard,
      tone: 'warning',
      href: `${SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.BILLING_INVOICES}?status=PENDING`,
    },
    {
      id: 'platform-health',
      label: t('ui.kpi_platform_health'),
      value: healthDisplay,
      trend: undefined,
      trendUp: healthScore !== undefined ? healthScore >= 80 : true,
      icon: CheckCircle2,
      tone: healthScore !== undefined && healthScore < 80 ? 'warning' : 'success',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.ANALYTICS_REPORTS_HEALTH,
    },
    {
      id: 'trials-expiring-seven-days',
      label: t('ui.kpi_trials_expiring_7d'),
      value: formatNumber(metrics.trialsExpiringIn7Days || 0),
      trend: undefined,
      trendUp: false,
      icon: AlertCircle,
      tone: 'warning',
      href: trialGymsHref,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      {kpiCards.map((card) => {
        const Icon = card.icon;
        const accent = resolveKpiAccent(card.tone);
        return (
          <Link
            key={card.id}
            href={card.href}
            data-testid={`superadmin-dashboard-kpi-${card.id}`}
            className={`relative overflow-hidden min-w-0 rounded-2xl p-5 shadow-card border border-border bg-card flex flex-col justify-between ${accent.hoverBorder} motion-safe:hover:-translate-y-0.5 motion-safe:transition-all motion-safe:duration-base cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page`}
          >
            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <span className="block text-text-secondary font-semibold text-xs uppercase tracking-wider truncate" title={card.label}>{card.label}</span>
                <div className="text-2xl font-extrabold text-text-primary tabular-nums mt-2 truncate">{card.value}</div>
              </div>
              <div className={`p-2.5 rounded-xl border border-border flex items-center justify-center shrink-0 ${accent.badge}`}>
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
              </div>
            </div>
            {card.trend && (
              <p className={`relative text-xs mt-3 pt-2.5 border-t border-border font-medium ${card.trendUp ? 'text-success-text' : 'text-danger-text'}`}>
                {card.trendUp ? '↑' : '↓'} {card.trend}
              </p>
            )}
          </Link>
        );
      })}
    </div>
  );
}
