// RESPONSIBILITY: Feature-local Suspense loading skeleton for analytics_reports_health.
'use client';
import { useTranslations } from 'next-intl';

export default function SuperadminAnalyticsReportsHealthPageSuspenseSkeleton() {
  const t = useTranslations('superadmin_analytics_reports');

  return (
    <section
      role="status"
      aria-busy="true"
      aria-label={t('ui.route_loading')}
      className="min-w-0 max-w-full overflow-x-hidden space-y-6 p-4 sm:p-6 motion-safe:animate-pulse"
      data-testid="analytics_reports_health-route-loading"
    >
      <div aria-hidden="true" className="h-20 rounded-2xl border border-border bg-skeleton-base" />
      <div aria-hidden="true" className="h-16 rounded-2xl border border-border bg-skeleton-base" />
      <div aria-hidden="true" className="h-80 rounded-2xl border border-border bg-skeleton-base" />
    </section>
  );
}
