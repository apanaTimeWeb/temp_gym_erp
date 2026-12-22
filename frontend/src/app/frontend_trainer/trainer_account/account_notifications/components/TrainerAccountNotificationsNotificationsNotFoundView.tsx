"use client";
// RESPONSIBILITY: Renders the not-found route/UI for the owning Trainer feature; data access remains in the feature API/query layer.
import { SearchX } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';

/**
 * @description Renders the notifications feature's in-module not-found state with safe recovery navigation.
 * @dependencies Uses url_config routes, next-intl translations, and lucide-react icons.
 * @edge-case Ensures >= 44x44px touch target, accessible focus ring, and high-contrast primary link.
 */
export function TrainerNotificationsNotFoundView() {
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  return (
    <div className="flex flex-col items-center justify-center min-h-96 p-8 text-center">
      <div className="bg-primary-subtle p-4 rounded-full mb-4">
        <SearchX size={18} className="text-primary-text" strokeWidth={2} aria-hidden="true" />
      </div>
      <h2 className="text-section-title font-bold text-text-primary mb-2">{t('TEXT_PAGE_NOT_FOUND')}</h2>
      <p className="text-text-secondary max-w-md mb-6">{t('TEXT_PAGE_NOT_FOUND_DESCRIPTION')}</p>
      <Link
        href={TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.DASHBOARD}
        className="min-h-11 inline-flex items-center justify-center px-6 py-2.5 bg-primary text-on-primary font-semibold rounded-lg hover:bg-primary-hover cursor-pointer motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        data-testid="trainer_notifications-notifications-not_found_back"
      >
        {t('TEXT_RETURN_TO_DASHBOARD')}
      </Link>
    </div>
  );
}

export default TrainerNotificationsNotFoundView;
