// RESPONSIBILITY: Renders ManagerDashboardOverviewMembershipDistribution's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import { useLocale, useTranslations } from 'next-intl';

import { DASHBOARD_PLAN_BG_COLORS } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/constants/manager_dashboard_overview_shared.constants';
import { useDashboardStatsQuery } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewQueries';
import { useManagerDashboardOverviewUrlState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewUrlState';
import { ManagerDashboardOverviewFormatNumber } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewFormatters';

/** @description Renders active membership plan breakdown with accessible progress meters and semantic theme tokens. @dependencies Dashboard query/URL hooks, plan style map, and Intl number formatter. @edge-case Displays localized empty copy when plan breakdown is empty. */
export default function ManagerDashboardOverviewMembershipDistribution() {
  const t = useTranslations('MANAGER_DASHBOARD');
  const locale = useLocale();

  const { range, startDate, endDate } = useManagerDashboardOverviewUrlState();
  const { data: stats } = useDashboardStatsQuery({
    range,
    ...(range === 'custom' && startDate ? { startDate } : {}),
    ...(range === 'custom' && endDate ? { endDate } : {}),
  });
  if (!stats) return null;

  const plans = stats.membersByPlan || [];
  const total = plans.reduce((a, b) => a + b.count, 0);

  return (
    <div className="relative overflow-hidden rounded-2xl shadow-card border border-border p-4 sm:p-5 bg-card">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-info to-success" />
      <div className="pb-3 mb-4 border-b border-border">
        <h2 className="font-bold text-base text-text-primary">{t('COPY_MEMBERSHIP_DISTRIBUTION')}</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {plans.map((p, __testIdIndex0) => {
          const scaledCount = p.count;
          const pct = total > 0 ? Math.round((scaledCount / total) * 100) : 0;
          const bgStyle = DASHBOARD_PLAN_BG_COLORS[p.plan] || 'bg-input';
          return (
            <div key={p.plan} className="min-w-0 rounded-xl p-4 bg-page border border-border">
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-3 h-3 rounded-full shrink-0 ${bgStyle}`} />
                <span className="text-sm font-semibold text-text-primary truncate">{p.plan}</span>
              </div>
              <div className="text-2xl font-extrabold tabular-nums text-text-primary">
                {ManagerDashboardOverviewFormatNumber(scaledCount, locale)}
              </div>
              <div className="mt-2 h-1.5 rounded-full overflow-hidden bg-border">
                <progress
                  data-testid={`manager_dashboard-manager-dashboard-membership-distribution-button-close-${__testIdIndex0}`}
                  value={pct}
                  max={100}
                  aria-label={`${p.plan} ${t('COPY_PROGRESS')}`}
                  className={`h-full w-full overflow-hidden rounded-full ${bgStyle}`}
                />
              </div>
              <div className="text-xs font-medium mt-1.5 text-text-secondary">
                {pct} {t('COPY_TOTAL')}
              </div>
            </div>
          );
        })}
        {plans.length === 0 && (
          <p className="text-sm py-4 text-text-secondary">{t('COPY_NO_DATA_AVAILABLE_YET')}</p>
        )}
      </div>
    </div>
  );
}
