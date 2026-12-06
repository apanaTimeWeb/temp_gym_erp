// RESPONSIBILITY: Composes the communications-history page heading, KPI summary, and history view; it does not fetch campaign history, own query keys, or send communications.
"use client";
import { useTranslations } from 'next-intl';
import ManagerCommunicationsCampaignsKPIs from '@/app/frontend_manager/manager_communications/communications_history/components/ManagerCommunicationsHistoryKPIs';
import ManagerCommunicationsCampaignsHistory from '@/app/frontend_manager/manager_communications/communications_history/components/ManagerCommunicationsHistoryHistory';

export default function CommunicationsHistoryMain() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-card dark:bg-gradient-to-br dark:from-[#211334] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#A855F7] via-[#EC4899] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">Communication History</h1>
        <p className="relative text-sm text-text-secondary mt-1">Review sent campaigns, delivery status, channels, and history filters.</p>
      </div>
      <ManagerCommunicationsCampaignsKPIs />
      <ManagerCommunicationsCampaignsHistory />
    </section>
  );
}
