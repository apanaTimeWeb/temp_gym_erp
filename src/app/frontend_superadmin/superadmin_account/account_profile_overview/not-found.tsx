// RESPONSIBILITY: Renders the route-segment not-found recovery state for account_profile_overview.
'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/config/superadmin_account_profile_overview.url_config';

/**
 * @description Renders the localized not-found recovery view for account_profile_overview.
 * @dependencies Uses module-local translations and centralized route constants only.
 * @edge-case Guarantees minimum 44px touch target and high-contrast focus ring on the recovery link.
 */
export default function SuperadminAccountProfileOverviewNotFound() {
  const t = useTranslations('superadmin_account_profile_overview');

  return (
    <div
      className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-6 sm:p-8 text-center shadow-card"
      data-testid="superadmin_account_profile-not-found-superadmin_account_profile-not-found-state"
    >
      <div
        className="flex h-16 w-16 items-center justify-center rounded-full bg-floating"
        aria-hidden="true"
        data-testid="superadmin_account_profile-not-found-not-found-not-found"
      >
        <span className="text-2xl font-bold text-text-secondary">{t('ui.404_4f4adcbf')}</span>
      </div>
      <div>
        <h2 className="text-section-title font-semibold text-text-primary">{t('ui.page_not_found_title_v3')}</h2>
        <p className="mt-1 max-w-md text-sm text-text-secondary">{t('ui.page_not_found_message_v3')}</p>
      </div>
      <Link
        href={SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_ROUTES.MAIN}
        data-testid="superadmin_account_profile-not-found-superadmin_account_profile-not-found-back"
        className="min-h-11 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors motion-safe:duration-base hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('ui.back_to_module_v3')}
      </Link>
    </div>
  );
}
