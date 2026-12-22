// RESPONSIBILITY: Renders the branded not-found recovery state for gyms_directory.
'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SUPERADMIN_GYMS_DIRECTORY_ROUTES } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/config/superadmin_gyms_directory.url_config';

/**
 * @description Renders the localized not-found recovery view for gyms_directory.
 * @dependencies Uses module-local translations and canonical route config only.
 * @edge-case Enforces h1 page landmark, 44px touch target, and focus-visible ring.
 */
export default function SuperadminGymsDirectoryNotFound() {
  const t = useTranslations('superadmin_gyms');

  return (
    <div
      className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-6 sm:p-8 text-center shadow-card"
      data-testid="superadmin_gyms-not-found-state"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-floating" aria-hidden="true">
        <span className="text-2xl font-bold text-text-secondary">404</span>
      </div>
      <div>
        <h1 className="text-page-title font-semibold text-text-primary">{t('ui.page_not_found_title')}</h1>
        <p className="mt-1 max-w-md text-sm text-text-secondary">{t('ui.page_not_found_message')}</p>
      </div>
      <Link
        href={SUPERADMIN_GYMS_DIRECTORY_ROUTES.DIRECTORY_LEAF}
        data-testid="superadmin_gyms-not-found-back"
        className="min-h-11 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors motion-safe:duration-base hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('ui.back_to_module')}
      </Link>
    </div>
  );
}
