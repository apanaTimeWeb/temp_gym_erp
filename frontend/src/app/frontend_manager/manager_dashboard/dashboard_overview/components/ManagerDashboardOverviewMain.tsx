// RESPONSIBILITY: Renders ManagerDashboardOverviewMain's feature UI and orchestrates presentation through module-owned hooks and section boundaries.
'use client';
import { useTranslations } from 'next-intl';

import ManagerDashboardOverviewDateFilterDropdown from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewDateFilterDropdown';
import ManagerDashboardOverviewExpiringMemberships from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewExpiringMemberships';
import ManagerDashboardOverviewKPIs from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewKPIs';
import ManagerDashboardOverviewMemberGrowthChart from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewMemberGrowthChart';
import ManagerDashboardOverviewMembershipDistribution from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewMembershipDistribution';
import ManagerDashboardOverviewPendingPayments from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewPendingPayments';
import ManagerDashboardOverviewPromoCard from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewPromoCard';
import ManagerDashboardOverviewRecentMembers from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewRecentMembers';
import ManagerDashboardOverviewRevenueChart from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewRevenueChart';
import ManagerDashboardOverviewSectionBoundary from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewSectionBoundary';
import { ManagerDashboardOverviewSkeleton } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewSkeleton';
import { useDashboardStatsQuery } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewQueries';
import { useManagerDashboardOverviewUrlState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewUrlState';
import { getManagerDashboardOverviewErrorMessage } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/manager_dashboard_overview.domain_error';

/**
 * @description Orchestrates the Manager Dashboard route by assembling isolated section-boundary panels and passing URL-backed query state.
 * @dependencies Consumes dashboard query/URL hooks, domain error mapper, and module-local section components.
 * @edge-case Preserves dashboard loading skeleton, safe error recovery, per-section error isolation, and responsive composition.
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
            {getManagerDashboardOverviewErrorMessage(error, t('TEXT_GENERIC_ERROR'))}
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

  const sectionErrorMsg = t('TEXT_SECTION_ERROR');
  const retryLabel = t('COPY_RETRY');

  return (
    <div className="min-h-full pb-10 bg-page text-text-primary">
      <div className="min-w-0 p-4 sm:p-6 space-y-5">
        <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-3">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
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

        <ManagerDashboardOverviewSectionBoundary sectionName="kpis" fallbackMessage={sectionErrorMsg} retryLabel={retryLabel}>
          <ManagerDashboardOverviewKPIs />
        </ManagerDashboardOverviewSectionBoundary>

        <div className="grid min-w-0 grid-cols-1 lg:grid-cols-2 gap-5">
          <ManagerDashboardOverviewSectionBoundary sectionName="revenue_chart" fallbackMessage={sectionErrorMsg} retryLabel={retryLabel}>
            <ManagerDashboardOverviewRevenueChart />
          </ManagerDashboardOverviewSectionBoundary>
          <ManagerDashboardOverviewSectionBoundary sectionName="member_growth_chart" fallbackMessage={sectionErrorMsg} retryLabel={retryLabel}>
            <ManagerDashboardOverviewMemberGrowthChart />
          </ManagerDashboardOverviewSectionBoundary>
        </div>

        <div className="grid min-w-0 grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 min-w-0">
            <ManagerDashboardOverviewSectionBoundary sectionName="recent_members" fallbackMessage={sectionErrorMsg} retryLabel={retryLabel}>
              <ManagerDashboardOverviewRecentMembers />
            </ManagerDashboardOverviewSectionBoundary>
          </div>
          <div className="space-y-4 min-w-0">
            <ManagerDashboardOverviewSectionBoundary sectionName="pending_payments" fallbackMessage={sectionErrorMsg} retryLabel={retryLabel}>
              <ManagerDashboardOverviewPendingPayments />
            </ManagerDashboardOverviewSectionBoundary>
            <ManagerDashboardOverviewSectionBoundary sectionName="expiring_memberships" fallbackMessage={sectionErrorMsg} retryLabel={retryLabel}>
              <ManagerDashboardOverviewExpiringMemberships />
            </ManagerDashboardOverviewSectionBoundary>
            <ManagerDashboardOverviewPromoCard />
          </div>
        </div>

        <ManagerDashboardOverviewSectionBoundary sectionName="membership_distribution" fallbackMessage={sectionErrorMsg} retryLabel={retryLabel}>
          <ManagerDashboardOverviewMembershipDistribution />
        </ManagerDashboardOverviewSectionBoundary>
      </div>
    </div>
  );
}
