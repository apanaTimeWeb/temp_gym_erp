// RESPONSIBILITY: Renders analytics page title heading and date-range dropdown filter.
'use client';

import { useTranslations } from 'next-intl';

import { SuperadminAnalyticsDashboardDateFilterDropdown } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_forms_and_filters/SuperadminAnalyticsDashboardDateFilterDropdown';

/**
 * @description Renders canonical page title, subtitle, and responsive date-range selector.
 * @dependencies Uses module translations and SuperadminAnalyticsDashboardDateFilterDropdown.
 * @edge-case Expands date filter cleanly at narrow mobile breakpoints.
 */
export function SuperadminAnalyticsDashboardPageHeader() {
  const t = useTranslations('superadmin_analytics');
  return (
    <header className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-page-title font-bold text-text-primary break-words">
            {t('ui.revenue_analytics_763da6e')}
          </h1>
          <p className="text-sm text-text-secondary break-words">
            {t('ui.global_saas_metrics_and_financial_intelligence_34f7b50')}
          </p>
        </div>
        <div className="w-full shrink-0 lg:w-auto">
          <SuperadminAnalyticsDashboardDateFilterDropdown />
        </div>
      </div>
    </header>
  );
}
