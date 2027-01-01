"use client";
// RESPONSIBILITY: Renders KPI cards for the Plan Revenue dashboard.
// DATA FLOW: feature data/state and user input → AdminFinancePlanRevenueAnalyticsKPIs → accessible UI/events routed to owning hooks (admin_finance/finance_plan_revenue_analytics/components/kpis/AdminFinancePlanRevenueAnalyticsKPIs.tsx)

import { useLocale, useTranslations } from 'next-intl';

import { IndianRupee, Users, TrendingUp, Award } from 'lucide-react';
import { ADMIN_FINANCE_PLAN_REVENUE_DEFAULT_CURRENCY_CODE } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/constants/AdminFinancePlanRevenueAnalyticsConstants';
import { AdminPlansFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/utils/AdminFinancePlanRevenueAnalyticsFormatCurrency';
import { formatNumber, formatPercent1dp } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/utils/AdminFinancePlanRevenueAnalyticsFormatters';
import type { AdminPlansRevenueKPIsProps } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/types/AdminFinancePlanRevenueAnalyticsKPIsPropsTypes';

/**
 * AdminFinancePlanRevenueAnalyticsKPIs renders the admin plans revenue kpis UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminFinancePlanRevenueAnalyticsKPIs: Renders KPI cards for the Plan Revenue dashboard.
 * @dependencies Consumes AdminPlansRevenueTypes, AdminPlansFormatters.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminFinancePlanRevenueAnalyticsKPIs({ aggregates }: AdminPlansRevenueKPIsProps) {
  const t = useTranslations();
  const locale = useLocale();
  const kpis = [
    {
      label: t('plans.AdminAuditRepair.totalRevenue'),
      value: AdminPlansFormatCurrency(aggregates.totalRevenue, aggregates.currency ?? ADMIN_FINANCE_PLAN_REVENUE_DEFAULT_CURRENCY_CODE, locale),
      icon: IndianRupee,
      iconColor: 'text-primary',
      iconBg: 'bg-primary-subtle border-border',
      topBar: 'from-primary via-warning to-transparent',
    },
    {
      label: t('plans.AdminAuditRepair.totalSubscriptions'),
      value: formatNumber(aggregates.totalSubscriptions, locale),
      icon: Users,
      iconColor: 'text-success-text',
      iconBg: 'bg-success-bg border-border',
      topBar: 'from-success via-info to-transparent',
    },
    {
      label: t('plans.AdminAuditRepair.avgRenewalRate'),
      value: `${formatPercent1dp(aggregates.avgRenewalRate, locale)}%`,
      icon: TrendingUp,
      iconColor: 'text-info-text',
      iconBg: 'bg-info-bg border-border',
      topBar: 'from-info via-primary to-transparent',
    },
    {
      label: t('plans.AdminAuditRepair.topPerformingPlan'),
      value: aggregates.topPerformingPlanName,
      icon: Award,
      iconColor: 'text-warning-text',
      iconBg: 'bg-warning-bg border-border',
      topBar: 'from-warning via-primary to-transparent',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" data-testid="admin_plans-adminplansrevenuekpis-summary">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <div key={kpi.label} className="relative overflow-hidden rounded-2xl p-5 shadow-card border border-border bg-card space-y-2">
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${kpi.topBar}`} />
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-secondary uppercase tracking-wider leading-snug">{kpi.label}</p>
              <div className={`p-2 rounded-xl border flex items-center justify-center shrink-0 ${kpi.iconBg}`}>
                <Icon size={18} strokeWidth={2} className={kpi.iconColor} aria-hidden="true" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-text-primary tabular-nums leading-tight break-words" title={kpi.value.toString()}>{kpi.value}</p>
          </div>
        );
      })}
    </div>
  );
}
