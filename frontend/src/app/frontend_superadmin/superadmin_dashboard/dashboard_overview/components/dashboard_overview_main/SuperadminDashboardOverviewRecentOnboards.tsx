// RESPONSIBILITY: Renders/orchestrates SuperadminDashboardOverviewRecentOnboards within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: Renders the recent tenant onboarding records and navigates to the tenant detail page.

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import Tooltip from '@/components/ui/Tooltip';

import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import { getDashboardPlanBadgeClass } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/constants/superadmin_dashboard_overview.constants';
import { formatDate, superadminDashboardDisplayValue } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/utils/SuperadminDashboardOverviewFormatters';

import type { SuperadminDashboardRecentOnboardsProps } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/superadmin_dashboard_overview.types';

/**
 * @description Renders the recent tenant onboarding records and navigates to the tenant detail page.
 * @dependencies Consumes feature-local state/data through its declared props and hooks; it does not own unrelated business state.
 */
export function SuperadminDashboardOverviewRecentOnboards({ recentOnboards }: SuperadminDashboardRecentOnboardsProps) {
  const t = useTranslations('superadmin_dashboard');
  const locale = useLocale();
  const router = useRouter();
  return (
    <div className="relative overflow-hidden bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-base font-bold text-text-primary">{t('ui.recent_onboards_bc6e20c')}</h2>
        <Link
          href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.GYMS_DIRECTORY}
          className="inline-flex min-h-11 items-center text-xs text-primary-text font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1"
          title={t('ui.view_all_gyms_title')}
        >
          {t('ui.view_all_gyms')}
        </Link>
      </div>
      {recentOnboards.length === 0 ? (
        <p className="rounded-xl border border-border bg-page p-6 text-center text-sm text-text-secondary" data-testid="superadmin-dashboard-recent-onboards-empty">
          {t('ui.no_recent_onboards')}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recentOnboards.map((tenant) => {
            const planUpper = tenant.plan?.trim().toUpperCase() || t('ui.plan_unknown');
            const planClass = getDashboardPlanBadgeClass(tenant.plan);
            return (
              <button
                type="button"
                key={tenant.id}
                onClick={() => router.push(SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.GYM_DETAIL(tenant.id))}
                data-testid={`superadmin_dashboard-recent-onboards-${tenant.id}-open`}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-page p-4 text-start hover:bg-surface-hover hover:border-border-focus motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
              >
                <div className="min-w-0 flex-1 flex flex-col items-start gap-1">
                  <Tooltip content={superadminDashboardDisplayValue(tenant.name)} className="max-w-full"><h3 className="text-sm font-semibold text-text-primary truncate max-w-full">{superadminDashboardDisplayValue(tenant.name)}</h3></Tooltip>
                  <Tooltip content={superadminDashboardDisplayValue(tenant.ownerName)} className="max-w-full"><p className="text-xs text-text-secondary truncate max-w-full">{superadminDashboardDisplayValue(tenant.ownerName)}</p></Tooltip>
                </div>
                <div className="ms-2 text-end flex flex-col items-end shrink-0">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${planClass}`}>
                    {planUpper}
                  </span>
                  <p className="text-xs text-text-secondary tabular-nums mt-2">{formatDate(tenant.createdAt, locale)}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
