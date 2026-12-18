// RESPONSIBILITY: Provides the communications-compose page shell and mounts the campaign composer; it does not select recipients, validate campaign payloads, or send messages.
'use client';

import { useTranslations } from 'next-intl';
import ManagerCommunicationsCampaignsComposer from '@/app/frontend_manager/manager_communications/communications_compose/components/ManagerCommunicationsComposeComposer';

export default function CommunicationsComposeMain() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5 bg-page text-text-primary">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-info to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('COPY_COMPOSE_TITLE')}</h1>
        <p className="relative text-sm text-text-secondary mt-1">{t('COPY_COMPOSE_SUBTITLE')}</p>
      </div>
      <ManagerCommunicationsCampaignsComposer />
    </section>
  );
}
