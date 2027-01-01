// RESPONSIBILITY: Renders branded 404 recovery view for analytics_reports_center using centralized route constants.
'use client';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SUPERADMIN_ANALYTICS_REPORTS_CENTER_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/config/superadmin_analytics_reports_center.url_config';

export default function ReportsNotFound() {
  const t = useTranslations('superadmin_analytics_reports');

  return (
    <div
      className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card p-6 sm:p-8 text-center shadow-card"
      data-testid="superadmin_analytics_reports-not-found-not-found-not-found"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-input border border-border">
        <span className="text-2xl font-bold text-text-secondary tabular-nums">{t('ui.404_4f4adcbf')}</span>
      </div>
      <div>
        <h1 className="mb-1 text-xl font-bold text-text-primary">{t('ui.report_not_found_1d333377')}</h1>
        <p className="max-w-sm text-sm text-text-secondary">
          {t('ui.the_report_you_are_looking_for_does_not_exis_45ea51ee')}
        </p>
      </div>
      <Link
        href={SUPERADMIN_ANALYTICS_REPORTS_CENTER_ROUTES.MAIN}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        data-testid="superadmin_analytics_reports-not-found-found-back-to-dashboard"
      >
        {t('ui.back_to_dashboard_3649f1cc')}
      </Link>
    </div>
  );
}
