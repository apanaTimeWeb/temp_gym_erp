// RESPONSIBILITY: Renders the route-segment not-found recovery state for account_security.
'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SUPERADMIN_ACCOUNT_SECURITY_ROUTES } from '@/app/frontend_superadmin/superadmin_account/account_security/config/superadmin_account_security.url_config';

/**
 * @description Renders the localized not-found recovery view for account_security.
 * @dependencies Uses module-local translations and centralized route constants only.
 * @edge-case Guarantees minimum 44px touch target and high-contrast focus ring on the recovery link.
 */
export default function SuperadminAccountSecurityNotFound() {
  const t = useTranslations('superadmin_account_security');

  return (
    <div
      className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-6 sm:p-8 text-center shadow-card"
      data-testid="superadmin_account_security-not-found-state"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-floating" aria-hidden="true">
        <span className="text-2xl font-bold text-text-secondary">{t('ui.404_4f4adcbf')}</span>
      </div>
      <div>
        <h2 className="text-section-title font-semibold text-text-primary">{t('ui.page_not_found_title')}</h2>
        <p className="mt-1 max-w-md text-sm text-text-secondary">{t('ui.page_not_found_message')}</p>
      </div>
      <Link
        href={SUPERADMIN_ACCOUNT_SECURITY_ROUTES.MAIN}
        data-testid="superadmin_account_security-not-found-back"
        className="min-h-11 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors motion-safe:duration-base hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('ui.back_to_module')}
      </Link>
    </div>
  );
}
