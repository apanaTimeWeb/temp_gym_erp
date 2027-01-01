// RESPONSIBILITY: Route-segment loading skeleton matching header, filter toolbar, and payout history table.
'use client';

import { useTranslations } from 'next-intl';

/** Accessible, layout-stable skeleton scoped to affiliates_payout_history. */
export default function SuperadminAffiliatesPayoutHistoryPageSuspenseSkeleton() {
  const t = useTranslations('superadmin_affiliates');
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label={t('ui.route_loading')}
      className="min-w-0 max-w-full space-y-5 overflow-x-hidden"
      data-testid="affiliates_payout_history-route-loading"
    >
      <div aria-hidden="true" className="min-h-24 h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      <div aria-hidden="true" className="min-h-16 h-16 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      <div aria-hidden="true" className="min-h-96 h-96 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
    </section>
  );
}
