// RESPONSIBILITY: Route-level loading skeleton for communications_automations.
import { getTranslations } from 'next-intl/server';

export default async function CommunicationsAutomationsMainLoading() {
  const t = await getTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  return (
    <div className="min-h-screen p-4 sm:p-6 space-y-5 bg-page" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{t('COPY_LOADING_AUTOMATIONS')}</span>
      <div className="h-24 rounded-2xl bg-skeleton-base motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-64 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-64 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
