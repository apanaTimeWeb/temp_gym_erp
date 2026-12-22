'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { SUPERADMIN_COMMUNICATION_NOTIFICATIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/config/superadmin_communication_notifications.url_config';

export default function NotificationsNotFound() {
  const t = useTranslations('superadmin_communication_notifications');

  return (
    <section
      className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-6 sm:p-8 text-center shadow-card"
      data-testid="communication_notifications-not-found"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-floating">
        <span className="text-3xl font-bold text-text-secondary">{t('ui.404_4f4adcbf')}</span>
      </div>
      <div>
        <h1 className="mb-1 text-lg font-semibold text-text-primary">{t('ui.page_not_found_title')}</h1>
        <p className="max-w-sm text-sm text-text-secondary">{t('ui.page_not_found_message')}</p>
      </div>
      <Link
        href={SUPERADMIN_COMMUNICATION_NOTIFICATIONS_ROUTES.MAIN}
        className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        data-testid="communication_notifications-not-found-back"
      >
        {t('ui.back_to_notifications')}
      </Link>
    </section>
  );
}
