// RESPONSIBILITY: Feature-local route loading skeleton for platform_configuration_integrations_management, with no sibling-module dependencies.
'use client';
import { useTranslations } from 'next-intl';

/** Accessible, layout-stable loading indicator scoped to its owning submodule. */
export default function SuperadminPlatformConfigurationIntegrationsManagementPageSuspenseSkeleton() {
  const t = useTranslations('superadmin_platform_configuration_integrations');
  return (
    <section role="status" aria-busy="true" aria-label={t('ui.route_loading')} className="min-w-0 max-w-full space-y-6 overflow-x-hidden p-4 sm:p-6" data-testid="platform_configuration_integrations_management-route-loading">
      <div aria-hidden="true" className="h-8 w-48 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <div key={item} aria-hidden="true" className="h-24 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse" />)}
      </div>
      <div aria-hidden="true" className="h-80 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
    </section>
  );
}
