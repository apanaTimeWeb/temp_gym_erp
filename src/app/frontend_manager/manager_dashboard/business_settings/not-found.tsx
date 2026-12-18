// RESPONSIBILITY: Renders the manager_settings not-found boundary and links back to the settings module home route.
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { MANAGER_BUSINESS_SETTINGS_ROUTES } from '@/app/frontend_manager/manager_dashboard/business_settings/config/manager_business_settings.url_config';

/** @description Renders the manager_settings 404 boundary using the canonical settings route config. @dependencies Uses module route config and server translations only. @edge-case Provides accessible 44x44px link target and semantic design tokens. */
export default async function NotFound() {
  const t = await getTranslations('MANAGER_BUSINESS_SETTINGS');
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-8 text-center bg-page text-text-primary">
      <div className="max-w-md w-full rounded-2xl border border-border bg-card p-8 shadow-card">
        <h1 className="text-4xl font-bold text-text-primary mb-3">404</h1>
        <h2 className="text-2xl font-semibold text-text-primary mb-2">{t('TEXT_404_TITLE')}</h2>
        <p className="text-text-secondary mb-6">{t('TEXT_404_DESCRIPTION')}</p>
        <Link
          data-testid="manager_settings-not-found-home"
          href={MANAGER_BUSINESS_SETTINGS_ROUTES.PAGES.SETTINGS}
          className="inline-flex min-h-11 min-w-11 items-center justify-center px-6 py-2.5 bg-primary text-on-primary rounded-lg hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t('TEXT_404_RETURN')}
        </Link>
      </div>
    </div>
  );
}
