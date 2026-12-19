'use client';
// RESPONSIBILITY: Reusable localized 404 Not Found template for Superadmin modules.
import { AlertCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES as SUPERADMIN_PLATFORM_SHELL_NAVIGATION_DESTINATION_ROUTES_URL_CONTRACT } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/config/superadmin_platform_shell_navigation.url_config';

/**
 * @description Renders a localized Not Found view within the owning Superadmin shell.
 * @dependencies Uses next-intl role shell keys, lucide-react, and navigation URL config only.
 * @edge-case Falls back to localized EN/HI copy when optional override props are omitted.
 */
export default function SuperadminPlatformShellNavigationNotFound({
  title,
  description,
  returnLink = SUPERADMIN_PLATFORM_SHELL_NAVIGATION_DESTINATION_ROUTES_URL_CONTRACT.SUPERADMIN_PLATFORM_SHELL_NAVIGATION_DESTINATION_ROUTES.DASHBOARD,
  returnText,
}: {
  title?: string;
  description?: string;
  returnLink?: string;
  returnText?: string;
}) {
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');
  return (
    <section
      aria-labelledby="superadmin-nav-not-found-title"
      className="min-h-96 flex flex-col items-center justify-center text-center p-6 bg-card rounded-xl border border-border shadow-card mt-4 break-words"
      data-testid="superadmin_platform_shell_layout-layoutnotfound-state"
    >
      <AlertCircle size={18} strokeWidth={2} className="text-text-secondary mb-4" aria-hidden="true" />
      <h1 id="superadmin-nav-not-found-title" className="text-lg font-bold text-text-primary mb-2">{title ?? t('ui.page_not_found_title')}</h1>
      <p className="text-text-secondary mb-6">{description ?? t('ui.page_not_found_message')}</p>
      <Link
        href={returnLink}
        className="inline-flex min-h-11 min-w-11 max-w-full items-center justify-center px-4 py-2 bg-primary text-on-primary rounded-lg hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        data-testid="SuperadminPlatformShellLayoutStyles-superadmin-not-found-superadmin-not-found-link"
      >
        {returnText ?? t('ui.back_to_dashboard_v3')}
      </Link>
    </section>
  );
}
