"use client";
// RESPONSIBILITY: Main entry point for the dashboard module. Renders layout, handles high-level loading/error states, and sets up Context.
// DATA FLOW: feature data/state and user input → AdminDashboardOverviewMain → accessible UI/events routed to owning hooks (admin_dashboard/dashboard_overview/components/main_view/AdminDashboardOverviewMain.tsx)

import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAdminDashboardLogic } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardOverviewLogic';
import AdminDashboardKPIs from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/kpis/AdminDashboardOverviewKPIs';
import AdminDashboardBranchLeaderboard from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/branch_leaderboard/AdminDashboardOverviewBranchLeaderboard';
import AdminDashboardAlerts from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/alerts/AdminDashboardOverviewAlerts';
import AdminDashboardRevenueTrend from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/revenue_trend/AdminDashboardOverviewRevenueTrend';
import AdminDashboardExpiringWidget from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/expiring_widget/AdminDashboardOverviewExpiringWidget';
import AdminDashboardAttendanceTrend from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/attendance_trend/AdminDashboardOverviewAttendanceTrend';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/searchable_dropdown/AdminDashboardOverviewSearchableDropdown';
import { AdminDashboardOverviewDateFilterDropdown as AdminDashboardDateFilterDropdown } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/date_filter/AdminDashboardOverviewDateFilterDropdown';
import AdminDashboardSkeleton from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/main_view/AdminDashboardOverviewSkeleton';
import { AdminDashboardOverviewSectionErrorBoundary } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/shell/AdminDashboardOverviewSectionErrorBoundary';

/**
 * AdminDashboardOverviewMain renders the admin dashboard main UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminDashboardOverviewMain: Main entry point for the dashboard module. Renders layout, handles high-level loading/error states, and sets up section error isolation.
 * @dependencies Consumes useAdminDashboardLogic, AdminDashboardKPIs, AdminDashboardBranchLeaderboard, AdminDashboardAlerts, AdminDashboardRevenueTrend, AdminDashboardAttendanceTrend, AdminDashboardExpiringWidget.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminDashboardOverviewMain() {
  const t = useTranslations();
  const tOverview = useTranslations('admin_dashboard_overview');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { status, error, retry, isDateRangeValid, stats } = useAdminDashboardLogic();

  const selectedBranchId = searchParams.get('branchId') || 'all';
  const branchOptions = [
    { label: t('dashboard.admin_dashboard_branch_leaderboard.allBranches'), value: 'all' },
    ...(stats?.branchLeaderboard ?? []).map((b) => ({ label: b.name, value: b.id })),
  ];

  const handleBranchChange = (value: string | number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'all') params.delete('branchId');
    else params.set('branchId', String(value));
    params.delete('page');
    router.replace(`${pathname}${params.toString() ? `?${params.toString()}` : ''}`, { scroll: false });
  };

  if (status === 'pending') return <div className="min-h-full"><AdminDashboardSkeleton /></div>;

  if (status === 'error') {
    return (
      <main className="min-h-full p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="text-page-title font-extrabold text-text-primary">{tOverview('header.title')}</h1>
          <AdminDashboardDateFilterDropdown />
        </div>
        <div role="alert" className="rounded-lg border border-border bg-danger-bg p-4 text-danger-text">
          <p>{error || t('dashboard.DashboardError.text_22b2c820bf')}</p>
          {isDateRangeValid && <button type="button" onClick={() => void retry()} className="mt-3 min-h-11 min-w-11 rounded-md border border-border bg-card px-3 text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base" data-testid="dashboard-overview-dashboard-overview-main-retry">{t('dashboard.DashboardError.retryAction')}</button>}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-full pb-10">
      <div className="p-4 sm:p-6 space-y-5">

        <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-4">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary-text">
                <span className="h-2 w-2 rounded-full bg-primary motion-safe:animate-pulse motion-safe:duration-base" aria-hidden="true" />
                {t('dashboard.admin_dashboard_main.commandHubBadge')}
              </span>
              <h1 className="text-page-title font-extrabold text-text-primary">
                {tOverview('header.title')}
              </h1>
              <p className="text-sm text-secondary">
                {tOverview('header.subtitle')}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto shrink-0">
              <div className="w-full sm:w-64 md:hidden">
                <AdminNavigationLayoutSearchableDropdown
                  options={branchOptions}
                  value={selectedBranchId}
                  onChange={handleBranchChange}
                  placeholder={t('dashboard.admin_dashboard_main.branchFilterPlaceholder')}
                  testId="admin-dashboard-branch-filter-dropdown"
                />
              </div>
              <div className="w-full sm:w-auto">
                <AdminDashboardDateFilterDropdown />
              </div>
            </div>
          </div>
        </section>

        {/* KPIs */}
        <AdminDashboardOverviewSectionErrorBoundary sectionId="kpis">
          <AdminDashboardKPIs />
        </AdminDashboardOverviewSectionErrorBoundary>

        {/* Row 2: Leaderboard + Alerts */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-stretch">
          <div className="xl:col-span-2 min-w-0">
            <AdminDashboardOverviewSectionErrorBoundary sectionId="branch_leaderboard">
              <AdminDashboardBranchLeaderboard />
            </AdminDashboardOverviewSectionErrorBoundary>
          </div>
          <div className="min-w-0">
            <AdminDashboardOverviewSectionErrorBoundary sectionId="system_alerts">
              <AdminDashboardAlerts />
            </AdminDashboardOverviewSectionErrorBoundary>
          </div>
        </div>

        {/* Row 3: Revenue Trend */}
        <div className="min-w-0">
          <AdminDashboardOverviewSectionErrorBoundary sectionId="revenue_trend">
            <AdminDashboardRevenueTrend />
          </AdminDashboardOverviewSectionErrorBoundary>
        </div>

        {/* Row 4: Attendance Trend + Expiring Widget */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-stretch">
          <div className="xl:col-span-2 min-w-0">
            <AdminDashboardOverviewSectionErrorBoundary sectionId="attendance_trend">
              <AdminDashboardAttendanceTrend />
            </AdminDashboardOverviewSectionErrorBoundary>
          </div>
          <div className="min-w-0">
            <AdminDashboardOverviewSectionErrorBoundary sectionId="expiring_memberships">
              <AdminDashboardExpiringWidget />
            </AdminDashboardOverviewSectionErrorBoundary>
          </div>
        </div>

      </div>
    </main>
  );
}
