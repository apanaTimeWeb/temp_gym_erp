// RESPONSIBILITY: Recoverable 404 route boundary linking back to SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES.MAIN.
'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/config/superadmin_analytics_reports_cancellations.url_config';

/** Renders branded 404 recovery inside analytics_reports_cancellations. */
export default function SuperadminAnalyticsReportsCancellationsNotFound() {
  const t = useTranslations('superadmin_analytics_reports');
  return (
    <div
      className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card p-6 sm:p-8 text-center shadow-card"
      data-testid="analytics_reports_cancellations-not-found-state"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-floating" aria-hidden="true">
        <span className="text-2xl font-bold text-text-secondary">{t('ui.404_4f4adcbf')}</span>
      </div>
      <div>
        <h2 className="text-section-title font-semibold text-text-primary">{t('ui.report_not_found_1d333377')}</h2>
        <p className="mt-1 max-w-md text-sm text-text-secondary">
          {t('ui.the_report_you_are_looking_for_does_not_exis_45ea51ee')}
        </p>
      </div>
      <Link
        href={SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES.MAIN}
        className="min-h-11 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors motion-safe:duration-base hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('ui.back_to_cancellations_report')}
      </Link>
    </div>
  );
}
