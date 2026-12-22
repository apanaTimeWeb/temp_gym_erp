// RESPONSIBILITY: Route-segment not-found boundary for platform_configuration_release_notes.
'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_ROUTES } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/config/superadmin_platform_configuration_release_notes.url_config';

export default function SuperadminPlatformConfigurationReleaseNotesNotFound() {
  const t = useTranslations('superadmin_platform_configuration_release_notes');
  return (
    <div
      className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center shadow-card"
      data-testid="platform_configuration_release_notes-not-found"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-floating" aria-hidden="true">
        <span className="text-2xl font-bold text-text-secondary">{t('ui.404_4f4adcbf')}</span>
      </div>
      <div>
        <h1 className="text-lg font-semibold text-text-primary">{t('ui.page_not_found_title')}</h1>
        <p className="mt-1 max-w-md text-sm text-text-secondary">{t('ui.page_not_found_message')}</p>
      </div>
      <Link
        href={SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_ROUTES.MAIN}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors"
      >
        {t('ui.back_to_module')}
      </Link>
    </div>
  );
}
