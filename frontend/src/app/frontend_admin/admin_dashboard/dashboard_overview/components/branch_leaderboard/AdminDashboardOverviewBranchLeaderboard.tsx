"use client";
// RESPONSIBILITY: Renders the dashboard branch leaderboard with accessible, functional column sorting.
// DATA FLOW: feature data/state and user input → AdminDashboardOverviewBranchLeaderboard → accessible UI/events routed to owning hooks (admin_dashboard/dashboard_overview/components/branch_leaderboard/AdminDashboardOverviewBranchLeaderboard.tsx)

import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { LeaderboardSortDirection, LeaderboardSortKey } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/AdminDashboardOverviewBranchLeaderboardTypes';
import { AdminDashboardFormatCurrency } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewFormatCurrency';
import { useAdminDashboardLogic } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardOverviewLogic';
import { TrendingUp, TrendingDown, Minus, Building2, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import AdminDashboardBranchLeaderboardSortIcon from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/branch_leaderboard/AdminDashboardOverviewBranchLeaderboardSortIcon';
import { ADMIN_DASHBOARD_ROUTES } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';
import { sortAdminBranchPerformanceRows } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewSortBranchPerformanceRows';
import { AdminDashboardOverviewEmptyState as AdminDashboardEmptyState } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/empty_state/AdminDashboardOverviewEmptyState';
import { CopyButton } from '@/components/ui/CopyButton';

/**
 * AdminDashboardOverviewBranchLeaderboard renders the admin dashboard branch leaderboard UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminDashboardOverviewBranchLeaderboard: Renders the dashboard branch leaderboard with accessible, functional column sorting.
 * @dependencies Consumes AdminDashboardBranchLeaderboardTypes, AdminDashboardFormatCurrency, useAdminDashboardLogic, AdminDashboardBranchLeaderboardSortIcon, AdminDashboardTypes.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminDashboardOverviewBranchLeaderboard() {
  const locale = useLocale();
  const t = useTranslations();

  const { stats } = useAdminDashboardLogic();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedBranchId = searchParams.get('branchId') || 'all';
  const [sortKey, setSortKey] = useState<LeaderboardSortKey>('revenue');
  const [sortDir, setSortDir] = useState<LeaderboardSortDirection>('desc');

  const rows = useMemo(
    () => sortAdminBranchPerformanceRows(stats?.branchLeaderboard ?? [], sortKey, sortDir),
    [stats?.branchLeaderboard, sortKey, sortDir]
  );

  const handleBranchSelect = (branchId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (branchId === 'all') params.delete('branchId');
    else params.set('branchId', branchId);
    params.delete('page');
    router.replace(`${pathname}${params.toString() ? `?${params.toString()}` : ''}`, { scroll: false });
  };

  const handleSort = (key: LeaderboardSortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  if (!stats) return null;
  if (stats.branchLeaderboard.length === 0) {
    return (
      <AdminDashboardEmptyState
        title={t('dashboard.admin_dashboard_branch_leaderboard.text_b84bd2d793')}
        description={t('dashboard.admin_dashboard_branch_leaderboard.auto_d88f3d054d')}
      />
    );
  }

  return (
    <div className="bg-card backdrop-blur-xl border border-border rounded-2xl shadow-card overflow-hidden">
      <div className="flex items-center gap-3 p-4 sm:p-6 border-b border-border bg-floating">
        <div className="p-2.5 bg-primary-subtle text-primary-text rounded-xl shrink-0">
          <Building2 size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-text-primary">
            {t('dashboard.admin_dashboard_branch_leaderboard.text_186698a248')}
          </h2>
          <p className="text-xs text-secondary">
            {t('dashboard.admin_dashboard_branch_leaderboard.text_f2cb6cc8de')}
          </p>
        </div>
      </div>
      <div className="max-h-160 overflow-auto">
        <table data-admin-responsive-table className="w-full md:min-w-160 text-start border-collapse max-md:[&_tbody_td]:text-start max-md:[&_tbody_td]:items-center max-md:[&_tbody_td::before]:text-start">
          <thead className="sticky top-0 z-10 bg-floating">
            <tr className="border-b border-border text-xs font-semibold text-secondary uppercase tracking-wider">
              <th className="sticky start-0 z-10 bg-floating border-e border-border py-3 px-4 w-12">
                {t('dashboard.admin_dashboard_branch_leaderboard.text_dd48a11495')}
              </th>
              {(['name', 'revenue', 'activeMembers'] as const).map((key, __testIdIndex35) => (
                <th
                  tabIndex={0}
                  aria-sort={sortKey === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      event.currentTarget.click();
                    }
                  }}
                  key={key}
                  onClick={() => handleSort(key)}
                  className="py-3 px-4 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  data-testid={`admin_dashboard-admin_dashboard-branch-leaderboard-control-map35-${__testIdIndex35}-1`}
                >
                  <div className={`${key === 'name' ? 'text-start' : 'text-end justify-end'} flex items-center gap-1.5`}>
                    {key === 'name'
                      ? t('dashboard.admin_dashboard_branch_leaderboard.auto_427d80bd4b')
                      : key === 'revenue'
                      ? t('dashboard.admin_dashboard_branch_leaderboard.auto_53620f46a5')
                      : t('dashboard.admin_dashboard_branch_leaderboard.auto_9ad7e475b7')}
                    <AdminDashboardBranchLeaderboardSortIcon column={key} sortKey={sortKey} sortDir={sortDir} />
                  </div>
                </th>
              ))}
              <th className="py-3 px-4 text-center">
                {t('dashboard.admin_dashboard_branch_leaderboard.text_dae07c6ee8')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((branch, index) => {
              const selected = selectedBranchId === branch.id;
              return (
                <tr
                  key={branch.id}
                  className={`motion-safe:transition-colors motion-safe:duration-base group cursor-pointer ${
                    selected ? 'bg-primary-subtle border-s-2 border-primary' : 'hover:bg-surface-hover'
                  }`}
                  tabIndex={0}
                  onClick={() => handleBranchSelect(branch.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleBranchSelect(branch.id);
                    }
                  }}
                  data-testid={`admin_dashboard-admin_dashboard-branch-leaderboard-control-2-map35-${index}-1`}
                >
                  <td className="sticky start-0 bg-card border-e border-border py-3 px-4 text-xs font-bold text-secondary">
                    {index + 1}.
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-text-primary">{branch.name}</span>
                      <CopyButton value={branch.name} label={branch.name} />
                      <Link
                        href={ADMIN_DASHBOARD_ROUTES.gymBranchDirectory(branch.name)}
                        onClick={(e) => e.stopPropagation()}
                        className="min-h-11 min-w-11 inline-flex items-center justify-center text-secondary hover:text-primary-text rounded-lg hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        title={t('dashboard.admin_dashboard_branch_leaderboard.viewInDirectory', { branch: branch.name })}
                        aria-label={t('dashboard.admin_dashboard_branch_leaderboard.viewInDirectory', { branch: branch.name })}
                      >
                        <ExternalLink size={18} strokeWidth={2} aria-hidden="true" />
                      </Link>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-end">
                    <span className="text-sm font-bold text-success-text tabular-nums">
                      {AdminDashboardFormatCurrency(branch.revenue, stats.currency, locale)}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-end">
                    <span className="text-sm font-medium text-text-primary tabular-nums">{branch.activeMembers}</span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex justify-center">
                      {branch.trend === 'up' && <TrendingUp size={18} className="text-success-text" aria-hidden="true" strokeWidth={2} />}
                      {branch.trend === 'down' && <TrendingDown size={18} className="text-danger-text" aria-hidden="true" strokeWidth={2} />}
                      {branch.trend === 'flat' && <Minus size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} />}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
