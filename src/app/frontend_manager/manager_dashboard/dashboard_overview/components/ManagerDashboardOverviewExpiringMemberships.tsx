// RESPONSIBILITY: Renders ManagerDashboardOverviewExpiringMemberships's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import Link from 'next/link';
import { useState } from 'react';

import { Search, BellRing } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { useManagerInfrastructureNavigationDestination } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureNavigationDestination';

import { useDashboardStatsQuery } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewQueries';
import { useManagerDashboardOverviewUrlState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewUrlState';
import { ManagerDashboardOverviewFormatDate } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewFormatters';

/** @description Renders expiring memberships widget with search filter and reminder toggle state. @dependencies Dashboard query/URL hooks, navigation helper, and date formatter. @edge-case Maintains 44x44px touch targets and semantic tokens across theme modes. */
export default function ManagerDashboardOverviewExpiringMemberships() {
  const t = useTranslations('MANAGER_DASHBOARD');
  const locale = useLocale();
  const navigationDestination = useManagerInfrastructureNavigationDestination('MEMBERS');

  const { range } = useManagerDashboardOverviewUrlState();
  const { data: stats } = useDashboardStatsQuery({ range });
  const [search, setSearch] = useState('');
  const [remindedId, setRemindedId] = useState<string | null>(null);

  if (!stats) return null;
  const list = stats.expiringMemberships || [];
  const filtered = list.filter((m) => m.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="relative overflow-hidden rounded-2xl shadow-card border border-border p-4 sm:p-5 bg-card">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-warning via-primary to-danger" />
      <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-border">
        <h2 className="font-bold text-base text-text-primary">{t('COPY_EXPIRING_MEMBERSHIPS')}</h2>
      </div>

      <div className="relative mb-4">
        <Search size={18} strokeWidth={2} className="absolute start-2.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
        <input
          className="min-h-11 w-full ps-8 pe-3 py-1.5 text-sm border border-border rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page bg-input text-text-primary"
          data-testid="manager_dashboard-manager-dashboard-expiring-memberships-input-value"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('COPY_SEARCH_NAME_1')}
          aria-label={t('COPY_SEARCH_NAME_1')}
        />
      </div>

      <div className="space-y-3">
        {filtered.slice(0, 5).map((m, mapIndex) => (
          <div key={m.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2 border-b last:border-0 border-border group">
            <div className="flex min-w-0 items-center gap-2">
              <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold bg-warning text-on-warning" data-testid="manager_dashboard-managerdashboardexpiringmemberships-status-badge-1">
                {m.name.charAt(0)}
              </div>
              <div>
                <Link
                  href={`/frontend_manager/manager_members/members_directory?search=${encodeURIComponent(m.name)}`}
                  className="text-sm font-medium text-text-primary break-words hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring rounded"
                  title={t('COPY_VIEW_IN_DIRECTORY', { name: m.name })}
                >
                  {m.name}
                </Link>
                <p className="text-xs text-text-secondary">
                  {t('COPY_EXPIRES_2')} {ManagerDashboardOverviewFormatDate(m.expiryDate, locale)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                className={`min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-lg motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
                  remindedId === m.id
                    ? 'text-on-success bg-success'
                    : 'text-text-secondary hover:text-warning-text hover:bg-warning-bg bg-surface-highlight'
                }`}
                data-testid={`manager_dashboard-dashboard-managerdashboardexpiringmemberships-button-send-reminder-${mapIndex}`}
                onClick={() => setRemindedId(m.id)}
                aria-label={t('COPY_SEND_REMINDER_FOR_MEMBER', { name: m.name })}
                aria-pressed={remindedId === m.id}
                title={t('COPY_SEND_REMINDER_2')}
                type="button"
              >
                <BellRing size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-sm text-center py-4 text-text-secondary">
            {search ? t('COPY_NO_RESULTS_FOR_QUERY', { query: search }) : t('COPY_NO_EXPIRING_MEMBERSHIPS')}
          </p>
        )}
      </div>

      <Link data-testid="manager_dashboard-manager-dashboard-expiring-memberships-navigation" href={navigationDestination} className="mt-3 min-h-11 flex items-center justify-center w-full text-center text-sm font-medium text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">
        {t('COPY_VIEW_ALL_MEMBERS')}
      </Link>
    </div>
  );
}
