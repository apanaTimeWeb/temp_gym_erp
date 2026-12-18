'use client';

import { useTranslations } from 'next-intl';

export default function CommunicationsComposeMainLoading() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  return (
    <div className="p-6 space-y-4 bg-page text-text-secondary" role="status" aria-live="polite">
      <span className="sr-only">{t('COPY_COMPOSE_LOADING')}</span>
      <div className="h-24 rounded-2xl bg-card border border-border motion-safe:animate-pulse" />
      <div className="h-96 rounded-2xl bg-card border border-border motion-safe:animate-pulse" />
    </div>
  );
}
