// RESPONSIBILITY: Provides the churn-recovery page shell and mounts the churn-recovery tab; it does not calculate churn risk, fetch member data, or send win-back campaigns.
"use client";
import { useTranslations } from 'next-intl';
import ManagerCommunicationsCampaignsChurnRecoveryTab from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryTab';

export default function CommunicationsChurnRecoveryMain() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const title = t.has('COPY_CHURN_RECOVERY_TITLE') ? t('COPY_CHURN_RECOVERY_TITLE') : 'Churn Recovery';
  const description = t.has('COPY_CHURN_RECOVERY_DESCRIPTION') ? t('COPY_CHURN_RECOVERY_DESCRIPTION') : 'Identify churn-risk members and manage win-back outreach.';
  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-card dark:bg-gradient-to-br dark:from-[#2B121B] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#F43F5E] via-[#FF5A1F] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{title}</h1>
        <p className="relative text-sm text-text-secondary mt-1">{description}</p>
      </div>
      <ManagerCommunicationsCampaignsChurnRecoveryTab />
    </section>
  );
}
