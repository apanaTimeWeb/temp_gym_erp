// RESPONSIBILITY: Renders Tenant Health report list as mobile card stack (<768px) and desktop table (>=768px).
'use client';
import { useLocale, useTranslations } from 'next-intl';

import { SuperadminAnalyticsReportsHealthEmptyState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/reports_center_tabs/SuperadminAnalyticsReportsHealthEmptyState';
import { SuperadminAnalyticsReportsHealthMobileCard } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/reports_center_tabs/SuperadminAnalyticsReportsHealthMobileCard';
import { SuperadminAnalyticsReportsHealthRow } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/reports_center_tabs/SuperadminAnalyticsReportsHealthRow';

import type { SuperadminAnalyticsReportsHealthTabProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/types/superadmin_analytics_reports_health_tab.types';

export function SuperadminAnalyticsReportsHealthPanel({
  sortedHealthData,
}: SuperadminAnalyticsReportsHealthTabProps) {
  const t = useTranslations('superadmin_analytics_reports');
  const locale = useLocale();

  if (sortedHealthData.length === 0) {
    return <SuperadminAnalyticsReportsHealthEmptyState />;
  }

  const headers = [
    t('ui.health_gym'),
    t('ui.health_plan'),
    t('ui.health_score'),
    t('ui.health_grade'),
    t('ui.health_members'),
    t('ui.health_last_login'),
    t('ui.health_payment'),
    t('ui.health_feature_use'),
    t('ui.health_tickets'),
  ];

  return (
    <>
      <div className="space-y-3 md:hidden">
        {sortedHealthData.map((row) => (
          <SuperadminAnalyticsReportsHealthMobileCard key={row.id} row={row} locale={locale} />
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-card md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start text-sm">
            <caption className="sr-only">{t('ui.health_table_caption')}</caption>
            <thead>
              <tr className="border-b border-border bg-surface-zebra">
                {headers.map((header, index) => (
                  <th
                    key={header}
                    scope="col"
                    className={`px-4 py-3 text-start text-xs font-bold uppercase tracking-wider text-text-secondary ${
                      index === 0 ? 'sticky start-0 z-10 border-e border-border bg-surface-zebra' : ''
                    }`}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedHealthData.map((row) => (
                <SuperadminAnalyticsReportsHealthRow key={row.id} row={row} locale={locale} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export default SuperadminAnalyticsReportsHealthPanel;
