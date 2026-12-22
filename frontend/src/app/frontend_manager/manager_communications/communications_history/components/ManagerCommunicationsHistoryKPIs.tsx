// RESPONSIBILITY: Renders summary KPI cards with matching loading skeletons and isolated error retry banner.
'use client';
import { AlertTriangle, BarChart3, Mail, MessageCircle, Send } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerStatCard from '@/components/ui/manager_stat_card/ManagerStatCard';

import { useManagerCommunicationsCampaignsLogic } from '@/app/frontend_manager/manager_communications/communications_history/hooks/useManagerCommunicationsHistoryLogic';
import { ManagerCommunicationsCampaignsFormatNumber } from '@/app/frontend_manager/manager_communications/communications_history/utils/ManagerCommunicationsHistoryFormatters';

/** @description Renders summary KPI cards for campaign delivery counts with zero CLS skeleton placeholders and isolated error retry. */
export default function ManagerCommunicationsCampaignsKPIs() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const locale = useLocale();

  const { kpis, kpisLoading, kpisIsError, kpisErrorMessage, retryKpis } = useManagerCommunicationsCampaignsLogic();

  if (kpisIsError && !kpis) {
    return (
      <section
        role="alert"
        data-testid="manager_communications-managercommunicationshistory-kpis-error"
        className="rounded-2xl border border-danger bg-danger-bg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2 text-sm text-danger-text font-medium">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
          <span>{kpisErrorMessage || t('COPY_HISTORY_KPI_ERROR')}</span>
        </div>
        <button
          type="button"
          onClick={() => { void retryKpis(); }}
          data-testid="manager_communications-managercommunicationshistory-kpis-retry"
          className="min-h-11 min-w-11 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page self-start sm:self-auto"
        >
          {t('COPY_RETRY')}
        </button>
      </section>
    );
  }

  if (kpisLoading || !kpis) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-hidden="true">
        {[0, 1, 2, 3].map((slot) => (
          <div key={`history-kpi-skeleton-${slot}`} className="h-24 rounded-2xl bg-card border border-border motion-safe:animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <ManagerStatCard title={t('COPY_TOTAL_MESSAGES_SENT')} value={ManagerCommunicationsCampaignsFormatNumber(kpis.totalSent, locale)} icon={Send} iconBg="bg-primary-subtle" iconColor="text-primary-text" />
      <ManagerStatCard title={t('COPY_WHATSAPP_SENT')} value={ManagerCommunicationsCampaignsFormatNumber(kpis.whatsappSent, locale)} icon={MessageCircle} iconBg="bg-success-bg" iconColor="text-success-text" />
      <ManagerStatCard title={t('COPY_EMAILS_SENT')} value={ManagerCommunicationsCampaignsFormatNumber(kpis.emailSent, locale)} icon={Mail} iconBg="bg-info-bg" iconColor="text-info-text" />
      <ManagerStatCard title={t('COPY_CAMPAIGNS_MONTH')} value={ManagerCommunicationsCampaignsFormatNumber(kpis.campaignsThisMonth, locale)} icon={BarChart3} iconBg="bg-primary-subtle" iconColor="text-primary-text" />
    </div>
  );
}
