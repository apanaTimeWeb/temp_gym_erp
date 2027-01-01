// RESPONSIBILITY: Accessible skeleton loading UI for Admin Profile matching the summary card, tabs, and form layout.
// DATA FLOW: Next.js route loading boundary → layout-matching skeleton blocks.

import { getTranslations } from 'next-intl/server';

/**
 * AdminProfileLoading renders the admin profile loading UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default async function AdminProfileLoading() {
  const t = await getTranslations('profile');
  return (
    <div className="p-4 sm:p-6 max-w-4xl space-y-6 w-full" role="status" aria-busy="true" aria-live="polite" data-testid="admin_profile-loading-state">
      <span className="sr-only">{t('loading_page')}</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="h-11 w-48 bg-skeleton-base motion-safe:animate-pulse rounded motion-safe:duration-base" />
        <div className="h-28 bg-skeleton-base motion-safe:animate-pulse rounded-xl border border-border motion-safe:duration-base" />
        <div className="h-11 w-64 bg-skeleton-base motion-safe:animate-pulse rounded-xl motion-safe:duration-base" />
        <div className="h-64 bg-skeleton-base motion-safe:animate-pulse rounded-xl border border-border motion-safe:duration-base" />
      </div>
    </div>
  );
}
