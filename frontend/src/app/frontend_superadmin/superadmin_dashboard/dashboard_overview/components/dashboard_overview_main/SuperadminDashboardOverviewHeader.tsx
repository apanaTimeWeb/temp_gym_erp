// RESPONSIBILITY: Renders/orchestrates SuperadminDashboardOverviewHeader within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: Renders the Dashboard header card with the local date filter. No API calls.
import { useTranslations } from 'next-intl';

import { SuperadminDashboardOverviewDateFilterDropdown } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/dashboard_overview_date_filter_dropdown/SuperadminDashboardOverviewDateFilterDropdown';

/**
 * @description Renders the Dashboard header with the local date filter.
 * @dependencies Consumes feature-local state/data through its declared props and hooks; it does not own unrelated business state.
 */
export function SuperadminDashboardOverviewHeader() {
  const t = useTranslations('superadmin_dashboard');
  return (
    <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
      <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-subtle bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary-text">
            <span className="h-2 w-2 rounded-full bg-primary motion-safe:animate-pulse" aria-hidden="true" />
            {t('ui.platform_ops_badge')}
          </span>
          <h1 className="text-page-title font-bold text-text-primary">{t('ui.saas_overview_f778888')}</h1>
          <p className="text-text-secondary text-sm">
            {t('ui.monitor_the_health_and_growth_of_your_multi_tena_2604f3c')}
          </p>
        </div>
        <div className="w-full lg:w-auto shrink-0">
          <SuperadminDashboardOverviewDateFilterDropdown />
        </div>
      </div>
    </section>
  );
}
