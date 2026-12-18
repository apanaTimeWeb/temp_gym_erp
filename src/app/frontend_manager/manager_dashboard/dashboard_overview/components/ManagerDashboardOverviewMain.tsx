// RESPONSIBILITY: Renders ManagerDashboardOverviewMain's feature UI and orchestrates presentation through module-owned hooks and panels.
'use client';
import { useTranslations } from 'next-intl';

import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';

import ManagerDashboardOverviewDateFilterDropdown from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewDateFilterDropdown';
import ManagerDashboardOverviewExpiringMemberships from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewExpiringMemberships';
import ManagerDashboardOverviewKPIs from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewKPIs';
import { ManagerDashboardOverviewSkeleton } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewSkeleton';
import ManagerDashboardOverviewMemberGrowthChart from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewMemberGrowthChart';
import ManagerDashboardOverviewMembershipDistribution from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewMembershipDistribution';
import ManagerDashboardOverviewPendingPayments from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewPendingPayments';
import ManagerDashboardOverviewPromoCard from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewPromoCard';
import ManagerDashboardOverviewRecentMembers from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewRecentMembers';
import ManagerDashboardOverviewRevenueChart from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewRevenueChart';
import { useDashboardStatsQuery } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewQueries';
import { useManagerDashboardOverviewUrlState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewUrlState';

/**
 * @description Orchestrates the Manager Dashboard route by assembling feature-local sections and passing URL-backed query state. It does not own API calls or business calculations.
 * @dependencies Consumes dashboard query/URL hooks and module-local section components.
 * @edge-case Preserves dashboard loading skeleton, non-technical error recovery, empty, and responsive section composition.
 */
export default function ManagerDashboardOverviewMain() {
  const t = useTranslations('MANAGER_DASHBOARD');

  const { range, startDate, endDate } = useManagerDashboardOverviewUrlState();
  const dashboardParams = {
    range,
    ...(range === 'custom' && startDate ? { startDate } : {}),
    ...(range === 'custom' && endDate ? { endDate } : {}),
  };
  const { data: stats, isPending, isError, error, refetch } = useDashboardStatsQuery(dashboardParams);

  if (isPending && !stats) return <ManagerDashboardOverviewSkeleton />;

  if (isError && !stats) {
    return (
      <div className="min-h-full flex items-center justify-center p-6 bg-page">
        <div className="text-center space-y-3 rounded-2xl border border-danger bg-card p-6 shadow-card">
          <p data-testid="manager_dashboard-manager-dashboard-main-status" role="alert" className="font-medium text-danger-text">
            {ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR'))}
          </p>
          <button
            className="min-h-11 min-w-11 px-4 py-2 rounded-md bg-primary text-on-primary font-medium hover:bg-primary-hover motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            data-testid="manager_dashboard-manager-dashboard-main-button-refresh"
            type="button"
            onClick={() => { void refetch(); }}
          >
            {t('COPY_RETRY')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full pb-10 bg-page text-text-primary">
      <div className="min-w-0 p-4 sm:p-6 space-y-5">
        <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-3">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-warning via-primary to-info" />
          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary-text">
                <span className="h-2 w-2 rounded-full bg-primary motion-safe:animate-pulse" aria-hidden="true" />
                {t('TEXT_BRANCH_OPERATIONS_HUB')}
              </span>
              <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_DASHBOARD')}</h1>
              <p className="text-sm text-text-secondary">{t('TEXT_DASHBOARD_OVERVIEW_SUBTITLE')}</p>
            </div>
            <div className="w-full lg:w-auto shrink-0">
              <ManagerDashboardOverviewDateFilterDropdown data-testid="manager_dashboard-managerdashboardmain-dashboard-date-filter-dropdown-1" />
            </div>
          </div>
        </section>

        <ManagerDashboardOverviewKPIs />

        <div className="grid min-w-0 grid-cols-1 lg:grid-cols-2 gap-5">
          <ManagerDashboardOverviewRevenueChart />
          <ManagerDashboardOverviewMemberGrowthChart />
        </div>

        <div className="grid min-w-0 grid-cols-1 xl:grid-cols-3 gap-5">
          <ManagerDashboardOverviewRecentMembers />
          <div className="space-y-4 min-w-0">
            <ManagerDashboardOverviewPendingPayments />
            <ManagerDashboardOverviewExpiringMemberships />
            <ManagerDashboardOverviewPromoCard />
          </div>
        </div>

        <ManagerDashboardOverviewMembershipDistribution />
      </div>
    </div>
  );
}
