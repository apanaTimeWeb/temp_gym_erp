// RESPONSIBILITY: Route-segment loading skeleton matching header, filter bar, summary/chart cards, and table.
'use client';

import { useTranslations } from 'next-intl';

/** Accessible layout-stable loading indicator scoped to analytics_reports_cancellations. */
export default function SuperadminAnalyticsReportsCancellationsPageSuspenseSkeleton() {
  const t = useTranslations('superadmin_analytics_reports');
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label={t('ui.route_loading')}
      className="min-w-0 max-w-full overflow-x-hidden space-y-5"
      data-testid="analytics_reports_cancellations-route-loading"
    >
      <div aria-hidden="true" className="min-h-24 h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      <div aria-hidden="true" className="min-h-16 h-16 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div aria-hidden="true" className="min-h-72 h-72 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
        <div aria-hidden="true" className="min-h-72 h-72 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div aria-hidden="true" className="min-h-64 h-64 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
    </section>
  );
}
