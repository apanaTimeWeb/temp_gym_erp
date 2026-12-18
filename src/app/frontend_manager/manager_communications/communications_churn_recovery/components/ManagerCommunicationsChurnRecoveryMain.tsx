// RESPONSIBILITY: Provides the churn-recovery page shell and mounts the churn-recovery tab; it does not calculate churn risk, fetch member data, or send win-back campaigns.
'use client';

import { useTranslations } from 'next-intl';
import ManagerCommunicationsCampaignsChurnRecoveryTab from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryTab';

export default function CommunicationsChurnRecoveryMain() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5 bg-page text-text-primary">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-danger via-warning to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('COPY_CHURN_RECOVERY_TITLE')}</h1>
        <p className="relative text-sm text-text-secondary mt-1">{t('COPY_CHURN_RECOVERY_DESCRIPTION')}</p>
      </div>
      <ManagerCommunicationsCampaignsChurnRecoveryTab />
    </section>
  );
}
