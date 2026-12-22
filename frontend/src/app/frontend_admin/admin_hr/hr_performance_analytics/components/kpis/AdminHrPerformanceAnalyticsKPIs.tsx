"use client";
// RESPONSIBILITY: Renders the top-level KPI cards for the Performance Dashboard.
// DATA FLOW: feature data/state and user input → AdminHrPerformanceAnalyticsKPIs → accessible UI/events routed to owning hooks (admin_hr/hr_performance_analytics/components/kpis/AdminHrPerformanceAnalyticsKPIs.tsx)

import { useLocale, useTranslations } from 'next-intl';
import { formatDecimal, formatNumber, formatPercent1dp } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/utils/AdminHrPerformanceAnalyticsFormatters';
import { UserPlus, Calendar, Star, Users } from 'lucide-react';
import type { AdminHrPerformanceKPIsProps } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/types/AdminHrPerformanceAnalyticsKPIsPropsTypes';

/**
 * AdminHrPerformanceAnalyticsKPIs renders the admin hr performance kpis UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default function AdminHrPerformanceAnalyticsKPIs({ aggregates }: AdminHrPerformanceKPIsProps) {
  const t = useTranslations();
  const locale = useLocale();
  const kpis = [
    {
      label: t('hr.AdminAuditRepair.totalSessions'),
      value: formatNumber(aggregates.totalSessions, locale),
      icon: Calendar,
      iconColor: 'text-primary',
      iconBg: 'bg-primary-subtle border-border',
    },
    {
      label: t('hr.AdminAuditRepair.membersAdded'),
      value: formatNumber(aggregates.totalMembersAdded, locale),
      icon: UserPlus,
      iconColor: 'text-success-text',
      iconBg: 'bg-success-bg border-border',
    },
    {
      label: t('hr.AdminAuditRepair.avgAttendance'),
      value: `${formatPercent1dp(aggregates.avgAttendance, locale)}%`,
      icon: Users,
      iconColor: 'text-info-text',
      iconBg: 'bg-info-bg border-border',
    },
    {
      label: t('hr.AdminAuditRepair.avgRating'),
      value: formatDecimal(aggregates.avgRating, locale),
      icon: Star,
      iconColor: 'text-warning-text',
      iconBg: 'bg-warning-bg border-border',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" data-testid="admin_hr-adminhrperformancekpis-summary">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <div
            key={kpi.label}
            className="rounded-2xl p-5 shadow-card border border-border bg-card flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-secondary uppercase tracking-wider mb-1 truncate">{kpi.label}</p>
              <p className="text-kpi font-extrabold text-text-primary tabular-nums">{kpi.value}</p>
            </div>
            <div className={`p-2.5 rounded-xl border flex items-center justify-center shrink-0 ${kpi.iconBg}`}>
              <Icon size={18} strokeWidth={2} className={kpi.iconColor} aria-hidden="true" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
