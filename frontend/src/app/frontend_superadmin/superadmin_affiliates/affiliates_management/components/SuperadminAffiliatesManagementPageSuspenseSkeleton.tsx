// RESPONSIBILITY: Route-segment loading skeleton for affiliates_management matching header, 2-card KPI bar, and table.
'use client';

import { useTranslations } from 'next-intl';

/** Accessible, layout-stable loading indicator scoped to affiliates_management. */
export default function SuperadminAffiliatesManagementPageSuspenseSkeleton() {
  const t = useTranslations('superadmin_affiliates');
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label={t('ui.route_loading')}
      className="min-w-0 max-w-full space-y-6 overflow-x-hidden"
      data-testid="affiliates_management-route-loading"
    >
      <div aria-hidden="true" className="min-h-24 h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[0, 1].map((item) => (
          <div
            key={item}
            aria-hidden="true"
            className="min-h-24 h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>
      <div aria-hidden="true" className="min-h-80 h-80 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
    </section>
  );
}
