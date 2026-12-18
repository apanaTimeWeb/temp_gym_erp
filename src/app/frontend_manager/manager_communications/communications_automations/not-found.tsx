// RESPONSIBILITY: Route-level 404 fallback for communications_automations.
import { getTranslations } from 'next-intl/server';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES } from '@/app/frontend_manager/manager_communications/communications_automations/config/manager_communications_communications_automations.url_config';

export default async function CommunicationsAutomationsMainNotFound() {
  const t = await getTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-8 text-center">
      <h2 className="text-4xl font-bold text-text-primary mb-3">404</h2>
      <h3 className="text-xl font-semibold text-text-primary mb-2">{t('TEXT_404_TITLE')}</h3>
      <p className="text-text-secondary mb-6 max-w-md">{t('COPY_AUTOMATIONS_NOT_FOUND')}</p>
      <a
        href={MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES.UI.HOME}
        className="min-h-11 min-w-11 inline-flex items-center justify-center px-6 py-2 bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {t('TEXT_404_RETURN')}
      </a>
    </div>
  );
}
