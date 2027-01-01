'use client';
// RESPONSIBILITY: Renders the frontend_superadmin role-level not-found recovery surface; it owns no business state.
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES as FRONTEND_SUPERADMIN_PUBLIC_ROUTES } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/config/superadmin_platform_shell_navigation.url_config';


/**
 * @description Renders the role-level 404 state for unmatched Superadmin routes.
 * @dependencies Uses role-level layout translations only. The recovery destination comes from the role-owned public route contract, avoiding an import of feature-owned URL configuration into the role root.
 * @edge-case Recovery always returns to the Superadmin dashboard and never crosses into another role container.
 */
export default function SuperadminRoleNotFound() {
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');
  return (
    <section
      aria-labelledby="frontend-superadmin-not-found-title"
      className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center break-words shadow-card"
      data-testid="frontend-superadmin-not-found-state"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-floating text-text-secondary" aria-hidden="true">
        <span className="text-lg font-bold text-text-secondary">404</span>
      </div>
      <div className="space-y-1">
        <h1 id="frontend-superadmin-not-found-title" className="text-page-title font-bold text-text-primary">{t('ui.page_not_found_title_v3')}</h1>
        <p className="max-w-md text-sm text-text-secondary">{t('ui.page_not_found_message_v3')}</p>
      </div>
      <Link
        href={FRONTEND_SUPERADMIN_PUBLIC_ROUTES.DASHBOARD}
        data-testid="frontend-superadmin-not-found-back"
        className="inline-flex min-h-11 min-w-11 max-w-full items-center justify-center rounded-md border border-border bg-card px-4 py-2 text-center text-sm font-semibold break-words text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('ui.back_to_dashboard_v3')}
      </Link>
    </section>
  );
}
