// RESPONSIBILITY: Renders the analytics page heading and the feature-owned date-range control.
'use client';
import { useTranslations } from 'next-intl';

import { SuperadminAnalyticsDashboardDateFilterDropdown } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_forms_and_filters/SuperadminAnalyticsDashboardDateFilterDropdown';

/**
 * @description Renders the page title, description, and date-range filter on a semantic card surface.
 * @dependencies Uses module translations and the feature date-range control only.
 * @edge-case Keeps the filter full width below the small breakpoint so controls never overflow.
 */
export function SuperadminAnalyticsDashboardPageHeader() {
  const t = useTranslations('superadmin_analytics');
  return (
    <header className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="superadmin-page-title text-text-primary">{t('ui.revenue_analytics_763da6e')}</h1>
          <p className="text-sm text-secondary">{t('ui.global_saas_metrics_and_financial_intelligence_34f7b50')}</p>
        </div>
        <div className="w-full shrink-0 lg:w-auto">
          <SuperadminAnalyticsDashboardDateFilterDropdown />
        </div>
      </div>
    </header>
  );
}
