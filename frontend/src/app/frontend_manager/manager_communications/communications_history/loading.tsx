'use client';

import { useTranslations } from 'next-intl';

export default function CommunicationsHistoryMainLoading() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  return (
    <div className="p-6 space-y-4 bg-page text-text-secondary" role="status" aria-live="polite">
      <span className="sr-only">{t('COPY_HISTORY_LOADING')}</span>
      <div className="h-24 rounded-2xl bg-card border border-border motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="h-24 rounded-2xl bg-card border border-border motion-safe:animate-pulse" />
        <div className="h-24 rounded-2xl bg-card border border-border motion-safe:animate-pulse" />
        <div className="h-24 rounded-2xl bg-card border border-border motion-safe:animate-pulse" />
        <div className="h-24 rounded-2xl bg-card border border-border motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
