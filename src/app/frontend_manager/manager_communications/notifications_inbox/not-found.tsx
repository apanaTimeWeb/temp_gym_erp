// RESPONSIBILITY: Renders the manager_notifications not-found boundary and links back to the module home route.
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { MANAGER_NOTIFICATIONS_INBOX_ROUTES } from '@/app/frontend_manager/manager_communications/notifications_inbox/config/manager_notifications_inbox.url_config';

/** @description Renders the manager_notifications 404 boundary using the module URL config home route. @dependencies Uses module route config and server translations only. @edge-case Uses semantic surface tokens and accessible 44x44px link target. */
export default async function NotFound() {
  const t = await getTranslations('MANAGER_NOTIFICATIONS_INBOX');
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-8 text-center bg-page text-text-primary">
      <div className="max-w-md w-full rounded-2xl border border-border bg-card p-8 shadow-card">
        <h1 className="text-4xl font-bold text-text-primary mb-3">404</h1>
        <h2 className="text-2xl font-semibold text-text-primary mb-2">{t('TEXT_404_TITLE')}</h2>
        <p className="text-text-secondary mb-6">{t('TEXT_404_DESCRIPTION')}</p>
        <Link
          data-testid="manager_notifications-not-found-home"
          href={MANAGER_NOTIFICATIONS_INBOX_ROUTES.UI.HOME}
          className="inline-flex min-h-11 min-w-11 items-center justify-center px-6 py-2.5 bg-primary text-on-primary rounded-lg hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t('TEXT_404_RETURN')}
        </Link>
      </div>
    </div>
  );
}
