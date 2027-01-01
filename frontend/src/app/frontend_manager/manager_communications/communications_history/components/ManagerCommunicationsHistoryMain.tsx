// RESPONSIBILITY: Composes the communications-history page heading, isolated KPI summary, and history table; it does not fetch data directly.
'use client';

import { useTranslations } from 'next-intl';
import ManagerCommunicationsCampaignsKPIs from '@/app/frontend_manager/manager_communications/communications_history/components/ManagerCommunicationsHistoryKPIs';
import ManagerCommunicationsCampaignsHistory from '@/app/frontend_manager/manager_communications/communications_history/components/ManagerCommunicationsHistoryHistory';
import ManagerCommunicationsHistorySectionBoundary from '@/app/frontend_manager/manager_communications/communications_history/components/ManagerCommunicationsHistorySectionBoundary';

export default function CommunicationsHistoryMain() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5 bg-page text-text-primary">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('COPY_HISTORY_TITLE')}</h1>
        <p className="relative text-sm text-text-secondary mt-1">{t('COPY_HISTORY_SUBTITLE')}</p>
      </div>
      <ManagerCommunicationsHistorySectionBoundary
        sectionName="kpis"
        fallbackMessage={t('COPY_HISTORY_KPI_ERROR')}
        retryLabel={t('COPY_RETRY')}
      >
        <ManagerCommunicationsCampaignsKPIs />
      </ManagerCommunicationsHistorySectionBoundary>
      <ManagerCommunicationsHistorySectionBoundary
        sectionName="history-table"
        fallbackMessage={t('TEXT_GENERIC_ERROR')}
        retryLabel={t('COPY_RETRY')}
      >
        <ManagerCommunicationsCampaignsHistory />
      </ManagerCommunicationsHistorySectionBoundary>
    </section>
  );
}
