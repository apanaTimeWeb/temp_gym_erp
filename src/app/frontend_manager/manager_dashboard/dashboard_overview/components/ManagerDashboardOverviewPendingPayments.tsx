// RESPONSIBILITY: Renders ManagerDashboardOverviewPendingPayments's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import { useState } from 'react';
import Link from 'next/link';

import { Search, X } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { useManagerInfrastructureNavigationDestination } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureNavigationDestination';

import { useDashboardStatsQuery } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewQueries';
import { useManagerDashboardOverviewUrlState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewUrlState';
import { ManagerDashboardOverviewFormatCurrency, ManagerDashboardOverviewFormatDate } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewFormatters';

/** @description Renders pending payments summary widget with search and directory deep-links. @dependencies Dashboard query/URL hooks, navigation destination, currency and date formatters. @edge-case Maintains semantic colors, 44px touch targets, and empty search results message. */
export default function ManagerDashboardOverviewPendingPayments() {
  const t = useTranslations('MANAGER_DASHBOARD');
  const navigationDestination = useManagerInfrastructureNavigationDestination('FINANCE');
  const locale = useLocale();

  const { range, startDate, endDate } = useManagerDashboardOverviewUrlState();
  const { data: stats } = useDashboardStatsQuery({
    range,
    ...(range === 'custom' && startDate ? { startDate } : {}),
    ...(range === 'custom' && endDate ? { endDate } : {}),
  });
  const [search, setSearch] = useState('');

  if (!stats) return null;
  const list = stats.pendingPaymentsList || [];
  const filtered = list.filter((p) => p.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="relative overflow-hidden rounded-2xl shadow-card border border-border p-4 sm:p-5 bg-card">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-danger" />
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-border">
        <h2 className="font-bold text-base text-text-primary">{t('COPY_PENDING_DUES_2')}</h2>
        <span data-testid="manager_dashboard-manager-dashboard-pending-payments-status" className="bg-danger-bg text-danger-text border border-danger px-2.5 py-1 rounded-full text-xs font-bold tabular-nums whitespace-nowrap">
          {filtered.length}
        </span>
      </div>

      <div className="relative mb-4">
        <Search size={18} strokeWidth={2} className="absolute start-2.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
        <input
          className="min-h-11 w-full ps-8 pe-11 py-2 text-sm border border-border rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page bg-input text-text-primary"
          data-testid="manager_dashboard-manager-dashboard-pending-payments-input-value"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('COPY_SEARCH_NAME_2')}
          aria-label={t('COPY_SEARCH_NAME_2')}
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label={t('COPY_CLEAR_SEARCH')}
            className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="space-y-3">
        {filtered.slice(0, 6).map((p) => (
          <div key={p.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2 border-b last:border-0 border-border group">
            <div className="flex min-w-0 items-center gap-2">
              <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold bg-danger text-on-danger" data-testid="manager_dashboard-managerdashboardpendingpayments-status-badge-1">
                {p.name.charAt(0)}
              </div>
              <div>
                <Link
                  href={`/frontend_manager/manager_members/members_directory?search=${encodeURIComponent(p.name)}`}
                  className="break-words text-sm font-medium text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring rounded"
                  title={t('COPY_VIEW_IN_DIRECTORY', { name: p.name })}
                >
                  {p.name}
                </Link>
                <p className="text-xs text-text-secondary">
                  {t('COPY_EXPIRES_1')} {ManagerDashboardOverviewFormatDate(p.expiryDate, locale)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <p className="break-words text-sm font-bold text-danger-text">{ManagerDashboardOverviewFormatCurrency(p.pendingAmount, ManagerEnvConfig.currencyCode, locale)}</p>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-sm text-center py-4 text-text-secondary">
            {search ? t('COPY_NO_RESULTS_FOR_QUERY', { query: search }) : t('COPY_NO_PENDING_PAYMENTS')}
          </p>
        )}
      </div>

      <Link data-testid="manager_dashboard-manager-dashboard-pending-payments-navigation" href={navigationDestination} className="mt-3 min-h-11 flex items-center justify-center w-full text-center text-sm font-medium text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">
        {t('COPY_VIEW_ALL_PENDING')}
      </Link>
    </div>
  );
}
