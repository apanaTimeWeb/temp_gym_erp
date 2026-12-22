// RESPONSIBILITY: Feature-local route loading skeleton for platform_configuration_release_notes.
'use client';

import { useTranslations } from 'next-intl';

/** Accessible, layout-stable loading indicator scoped to platform_configuration_release_notes. */
export default function SuperadminPlatformConfigurationReleaseNotesPageSuspenseSkeleton() {
  const t = useTranslations('superadmin_platform_configuration_release_notes');
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label={t('ui.route_loading')}
      className="min-h-64 min-w-0 max-w-full space-y-6 overflow-x-hidden rounded-xl border border-border bg-card p-6 shadow-card"
      data-testid="platform_configuration_release_notes-route-loading"
    >
      <div aria-hidden="true" className="h-8 w-64 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
      <div aria-hidden="true" className="h-48 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
    </section>
  );
}
