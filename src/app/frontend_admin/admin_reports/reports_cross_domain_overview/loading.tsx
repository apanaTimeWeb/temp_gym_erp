// RESPONSIBILITY: Accessible async skeleton loading UI for cross-domain executive reports overview.
// DATA FLOW: Next.js route loading boundary → layout-matching skeleton blocks.

import { getTranslations } from 'next-intl/server';

const REPORT_CARD_SKELETON_KEYS = ['rc-1', 'rc-2', 'rc-3', 'rc-4', 'rc-5', 'rc-6'] as const;

export default async function AdminReportsCrossDomainOverviewLoading() {
  const t = await getTranslations('reports_cross_domain_overview');
  return (
    <div
      className="space-y-4 p-4 sm:p-6"
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label={t('accessibility.loading')}
    >
      <span className="sr-only">{t('accessibility.loading')}</span>
      <div aria-hidden="true" className="space-y-4">
        <div className="h-20 w-full rounded-2xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
          <div className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
          <div className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {REPORT_CARD_SKELETON_KEYS.map((key) => (
            <div key={key} className="h-36 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
          ))}
        </div>
      </div>
    </div>
  );
}
