// RESPONSIBILITY: Renders ManagerDashboardOverviewRecentMembers's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { Search, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { useManagerInfrastructureNavigationDestination } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureNavigationDestination';

import { DASHBOARD_RECENT_MEMBERS_PAGE_SIZE, DASHBOARD_STATUS_STYLES, RECENT_MEMBERS_HEADERS } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/constants/manager_dashboard_overview_shared.constants';
import { useDashboardStatsQuery } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewQueries';
import { useManagerDashboardOverviewUrlState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewUrlState';
import { ManagerDashboardOverviewDisplayValue, ManagerDashboardOverviewFormatCurrency, ManagerDashboardOverviewFormatDate } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewFormatters';

const TABLE_COLUMN_COUNT = 5;
const SEARCH_DEBOUNCE_MS = 300;
const STATUS_LABEL_KEYS = {
  ACTIVE: 'COPY_STATUS_ACTIVE',
  PENDING: 'COPY_STATUS_PENDING',
  FROZEN: 'COPY_STATUS_FROZEN',
  EXPIRED: 'COPY_STATUS_EXPIRED',
  INACTIVE: 'COPY_STATUS_INACTIVE',
  BLACKLISTED: 'COPY_STATUS_BLACKLISTED',
} as const;

/** @description Renders recent members across responsive mobile card-list and sticky-column desktop table with cancellable debounced search and pagination. @dependencies Dashboard query/URL hooks, ManagerPagination, CopyButton, and Intl formatters. @edge-case Preserves search clear recovery, empty search messaging, z-10 sticky cells, and semantic theme tokens. */
export default function ManagerDashboardOverviewRecentMembers() {
  const t = useTranslations('MANAGER_DASHBOARD');
  const navigationDestination = useManagerInfrastructureNavigationDestination('MEMBERS');
  const locale = useLocale();

  const { range, startDate, endDate } = useManagerDashboardOverviewUrlState();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.get('recentMembersSearch') || '';
  const rawPage = Number.parseInt(searchParams.get('recentMembersPage') || '1', 10);
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const [localSearch, setLocalSearch] = useState(search);
  const [prevUrlSearch, setPrevUrlSearch] = useState(search);
  if (prevUrlSearch !== search) {
    setPrevUrlSearch(search);
    setLocalSearch(search);
  }

  // EFFECT: Commit debounced search input to URL with cancellation on rapid typing or clear.
  useEffect(() => {
    if (localSearch === search) return undefined;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (localSearch) params.set('recentMembersSearch', localSearch);
      else params.delete('recentMembersSearch');
      params.set('recentMembersPage', '1');
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [localSearch, pathname, router, search, searchParams]);

  const queryParams = useMemo(() => ({
    range,
    ...(range === 'custom' && startDate ? { startDate } : {}),
    ...(range === 'custom' && endDate ? { endDate } : {}),
    recentMembersSearch: search,
    recentMembersPage: String(currentPage),
    recentMembersLimit: String(DASHBOARD_RECENT_MEMBERS_PAGE_SIZE),
  }), [range, startDate, endDate, search, currentPage]);
  const { data: stats } = useDashboardStatsQuery(queryParams);

  if (!stats) return null;
  const paginated = stats.recentMembers || [];
  const totalRecentMembers = stats.totalRecentMembers ?? paginated.length;
  const totalPages = Math.max(1, Math.ceil(totalRecentMembers / DASHBOARD_RECENT_MEMBERS_PAGE_SIZE));

  const handleClearSearch = () => {
    setLocalSearch('');
    const params = new URLSearchParams(searchParams.toString());
    params.delete('recentMembersSearch');
    params.set('recentMembersPage', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('recentMembersPage', String(page));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const activeQuery = localSearch || search;

  return (
    <div className="relative rounded-2xl shadow-card border border-border overflow-hidden bg-card">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
      <div className="min-w-0 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-highlight">
        <h2 className="font-semibold text-text-primary">{t('COPY_RECENT_MEMBERS')}</h2>
        <div className="min-w-0 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 w-full sm:w-auto">
            <Search size={18} strokeWidth={2} className="absolute start-2.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input
              className="ps-8 pe-11 py-1.5 min-h-11 text-sm border border-border rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page w-full sm:w-56 max-w-full bg-input text-text-primary"
              data-testid="manager_dashboard-manager-dashboard-recent-members-input-value"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder={t('COPY_SEARCH_MEMBERS')}
              aria-label={t('COPY_SEARCH_MEMBERS')}
            />
            {localSearch && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label={t('COPY_CLEAR_SEARCH')}
                data-testid="manager_dashboard-recent-members-clear-search"
                className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>
          <Link data-testid="manager_dashboard-manager-dashboard-recent-members-navigation" href={navigationDestination} className="min-h-11 inline-flex items-center px-2 text-sm font-medium hover:underline text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">
            {t('COPY_VIEW_ALL')}
          </Link>
        </div>
      </div>

      <div className="md:hidden p-3" data-testid="manager_dashboard-dashboard-recent-members-mobile-list">
        {paginated.length > 0 ? (
          <ul className="list-none space-y-3" aria-label={t('COPY_RECENT_MEMBERS_TABLE_LABEL')}>
            {paginated.map((m) => {
              const statusStyle = DASHBOARD_STATUS_STYLES[m.status] || { bg: 'bg-input', text: 'text-text-secondary' };
              const statusKey = m.status in STATUS_LABEL_KEYS ? STATUS_LABEL_KEYS[m.status as keyof typeof STATUS_LABEL_KEYS] : null;
              return (
                <li key={m.id} className="min-w-0 rounded-lg border border-border bg-card p-3">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-0 break-words font-medium text-text-primary">
                      <Link href={`/frontend_manager/manager_members/members_directory?search=${encodeURIComponent(m.name)}`} className="hover:underline">
                        {m.name}
                      </Link>
                    </h3>
                    <span data-testid={`manager_dashboard-dashboard-recent-members-status-${m.id}`} className={`inline-flex max-w-full whitespace-normal break-words rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                      {statusKey ? t(statusKey) : m.status}
                    </span>
                  </div>
                  <dl className="mt-3 grid min-w-0 grid-cols-1 gap-2 text-sm">
                    <div className="flex min-w-0 flex-wrap justify-between gap-x-3 gap-y-1">
                      <dt className="text-text-secondary">{t('COPY_PLAN')}</dt>
                      <dd className="min-w-0 break-words text-end text-text-primary">{typeof m.plan === 'string' ? m.plan : ManagerDashboardOverviewDisplayValue(m.plan?.name)}</dd>
                    </div>
                    <div className="flex min-w-0 flex-wrap justify-between gap-x-3 gap-y-1">
                      <dt className="text-text-secondary">{t('COPY_JOINED')}</dt>
                      <dd className="min-w-0 break-words text-end text-text-primary">{ManagerDashboardOverviewFormatDate(m.joinDate, locale)}</dd>
                    </div>
                    <div className="flex min-w-0 flex-wrap justify-between gap-x-3 gap-y-1">
                      <dt className="text-text-secondary">{t('COPY_AMOUNT')}</dt>
                      <dd className="min-w-0 break-words text-end font-medium text-text-primary">{ManagerDashboardOverviewFormatCurrency(m.paidAmount, ManagerEnvConfig.currencyCode, locale)}</dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-text-secondary">
              {activeQuery ? t('TEXT_NO_MEMBERS_MATCHING_QUERY', { query: activeQuery }) : t('COPY_NO_MEMBERS_YET_ADD_FIRST_MEMBER')}
            </p>
            {activeQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="min-h-11 min-w-11 px-4 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {t('COPY_CLEAR_SEARCH')}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="hidden max-w-full max-h-160 overflow-auto md:block" tabIndex={0} role="region" aria-label={t('COPY_RECENT_MEMBERS_TABLE_LABEL')} data-testid="manager_dashboard-dashboard-recent-members-desktop-table">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('COPY_RECENT_MEMBERS_TABLE_LABEL')}</caption>
          <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
            <tr>
              {RECENT_MEMBERS_HEADERS.map((h, hIdx) => (
                <th
                  key={h}
                  scope="col"
                  className={`text-start text-xs font-semibold uppercase tracking-wider px-6 py-3 text-text-secondary whitespace-nowrap ${
                    hIdx === 0 ? 'sticky start-0 z-10 bg-surface-highlight border-e border-border' : ''
                  }`}
                >
                  {t(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginated.map((m) => {
              const statusStyle = DASHBOARD_STATUS_STYLES[m.status] || { bg: 'bg-input', text: 'text-text-secondary' };
              return (
                <tr key={m.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast group">
                  <td className="px-6 py-4 sticky start-0 z-10 bg-card border-e border-border whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm bg-primary-subtle text-primary-text">
                        {m.name.charAt(0) || '?'}
                      </div>
                      <Link
                        href={`/frontend_manager/manager_members/members_directory?search=${encodeURIComponent(m.name)}`}
                        className="text-sm font-medium text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring rounded"
                      >
                        {m.name}
                      </Link>
                      <CopyButton value={m.name} label={t('COPY_MEMBER_NAME')} />
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-text-secondary whitespace-nowrap">
                    {typeof m.plan === 'string' ? m.plan : ManagerDashboardOverviewDisplayValue(m.plan?.name)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span data-testid={`manager_dashboard-dashboard-recent-members-mobile-status-${m.id}`} className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                      {m.status in STATUS_LABEL_KEYS ? t(STATUS_LABEL_KEYS[m.status as keyof typeof STATUS_LABEL_KEYS]) : m.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-text-secondary whitespace-nowrap">
                    {ManagerDashboardOverviewFormatDate(m.joinDate, locale)}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-text-primary whitespace-nowrap">
                    {ManagerDashboardOverviewFormatCurrency(m.paidAmount, ManagerEnvConfig.currencyCode, locale)}
                  </td>
                </tr>
              );
            })}
            {paginated.length === 0 && (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT} className="text-center py-8 text-sm text-text-secondary">
                  <div className="space-y-3">
                    <p>{activeQuery ? t('TEXT_NO_MEMBERS_MATCHING_QUERY', { query: activeQuery }) : t('COPY_NO_MEMBERS_YET_ADD_FIRST_MEMBER')}</p>
                    {activeQuery && (
                      <button
                        type="button"
                        onClick={handleClearSearch}
                        className="min-h-11 min-w-11 px-4 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        {t('COPY_CLEAR_SEARCH')}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="border-t border-border p-4 bg-card">
        <ManagerPagination
          data-testid="manager_dashboard-managerdashboardrecentmembers-managerpagination-1"
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalRecentMembers}
          itemsPerPage={DASHBOARD_RECENT_MEMBERS_PAGE_SIZE}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  );
}
