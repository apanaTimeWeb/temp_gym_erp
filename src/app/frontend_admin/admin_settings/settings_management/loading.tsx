// RESPONSIBILITY: Next.js async Server Component loading.tsx rendering localized skeleton feedback while Settings loads.
// DATA FLOW: Next.js route suspense boundary → localized loading status → decorative semantic skeleton placeholders.

import { getTranslations } from 'next-intl/server';

/**
 * Loading renders the Settings route loading shell with accessible status semantics.
 * @remarks Keep this declaration isolated from unrelated business modules and preserve its documented contract.
 */
export default async function Loading() {
  const t = await getTranslations('settings');
  return (
    <div
      className="w-full space-y-6 p-4 sm:p-6"
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid="admin_settings-loading-state"
    >
      <span className="sr-only">{t('admin_settings_general.text_71dd223f6b')}</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4].map((id) => (
            <div key={`skeleton-nav-${id}`} className="h-32 bg-skeleton-base rounded-xl motion-safe:animate-pulse motion-safe:duration-base" />
          ))}
        </div>
        <div className="h-32 bg-skeleton-base rounded-xl border border-border motion-safe:animate-pulse motion-safe:duration-base" />
      </div>
    </div>
  );
}
