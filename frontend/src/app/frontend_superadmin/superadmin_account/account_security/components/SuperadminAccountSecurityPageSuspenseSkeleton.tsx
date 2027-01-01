// RESPONSIBILITY: Feature-local route loading skeleton for account_security Suspense fallback.
'use client';

import { useTranslations } from 'next-intl';

/** Accessible, layout-stable Suspense loading skeleton scoped to account_security. */
export default function SuperadminAccountSecurityPageSuspenseSkeleton() {
  const t = useTranslations('superadmin_account_security');
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label={t('ui.route_loading')}
      className="space-y-5"
      data-testid="superadmin_account_security-route-loading"
    >
      <div aria-hidden="true" className="h-20 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      <div aria-hidden="true" className="h-80 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
    </section>
  );
}
