// RESPONSIBILITY: Renders/orchestrates not-found within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: Renders the branded SuperadminPlatformShellLayoutStyles not-found state and provides recovery navigation to the owning feature.
import { useTranslations } from 'next-intl';

import Link from 'next/link';

import { SUPERADMIN_PLATFORM_SHELL_LAYOUT_ROUTES } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/config/superadmin_platform_shell_layout.url_config';



/**
 * @description Renders the module-local 404 state using semantic design tokens and the owning URL config.
 * @dependencies Uses module-local translations and URL configuration only.
 * @edge-case Keeps recovery navigation within the owning module so not-found flows do not leak into sibling business features.
 */
export default function SuperadminPlatformShellNavigationNotFound() {
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');
  return (
    <div className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center break-words shadow-card" data-testid="SuperadminPlatformShellLayoutStyles-not-found-state">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-floating text-text-secondary" aria-hidden="true">
        <span className="text-lg font-bold text-text-secondary">404</span>
      </div>
      <div>
        <h1 className="text-lg font-semibold text-text-primary">{t('ui.page_not_found_title')}</h1>
        <p className="mt-1 max-w-md text-sm text-text-secondary">{t('ui.page_not_found_message')}</p>
      </div>
      <Link href={SUPERADMIN_PLATFORM_SHELL_LAYOUT_ROUTES.MAIN} data-testid="SuperadminPlatformShellLayoutStyles-not-found-back" className="min-h-11 min-w-11 max-w-full inline-flex items-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary motion-safe:transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{t('ui.back_to_module')}</Link>
    </div>
  );
}
