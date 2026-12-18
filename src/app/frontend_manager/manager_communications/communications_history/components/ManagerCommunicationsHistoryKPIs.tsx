// RESPONSIBILITY: Renders ManagerCommunicationsCampaignsKPIs's feature UI and orchestrates presentation through module-owned hooks; it does not own API transport or business rules.
'use client';
import { Send, MessageCircle, Mail, BarChart3 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerStatCard from '@/components/ui/manager_stat_card/ManagerStatCard';

import { useManagerCommunicationsCampaignsLogic } from '@/app/frontend_manager/manager_communications/communications_history/hooks/useManagerCommunicationsHistoryLogic';
import { ManagerCommunicationsCampaignsFormatNumber } from '@/app/frontend_manager/manager_communications/communications_history/utils/ManagerCommunicationsHistoryFormatters';

/** @description Renders summary KPI cards for campaign delivery counts with locale-aware number formatting. @dependencies Logic hook, ManagerStatCard primitive, and Intl number formatter. @edge-case Returns null safely until KPI payload arrives so zero stale values flash. */
export default function ManagerCommunicationsCampaignsKPIs() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const locale = useLocale();

  const { kpis } = useManagerCommunicationsCampaignsLogic();
  if (!kpis) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <ManagerStatCard title={t('COPY_TOTAL_MESSAGES_SENT')} value={ManagerCommunicationsCampaignsFormatNumber(kpis.totalSent, locale)} icon={Send} iconBg="bg-primary-subtle" iconColor="text-primary-text" />
      <ManagerStatCard title={t('COPY_WHATSAPP_SENT')} value={ManagerCommunicationsCampaignsFormatNumber(kpis.whatsappSent, locale)} icon={MessageCircle} iconBg="bg-success-bg" iconColor="text-success-text" />
      <ManagerStatCard title={t('COPY_EMAILS_SENT')} value={ManagerCommunicationsCampaignsFormatNumber(kpis.emailSent, locale)} icon={Mail} iconBg="bg-info-bg" iconColor="text-info-text" />
      <ManagerStatCard title={t('COPY_CAMPAIGNS_MONTH')} value={ManagerCommunicationsCampaignsFormatNumber(kpis.campaignsThisMonth, locale)} icon={BarChart3} iconBg="bg-primary-subtle" iconColor="text-primary-text" />
    </div>
  );
}
