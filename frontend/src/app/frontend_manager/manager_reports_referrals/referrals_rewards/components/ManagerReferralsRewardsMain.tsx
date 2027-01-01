// RESPONSIBILITY: Renders ManagerReferralsRewardsMain's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerReferralsRewardsAddModal from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/components/ManagerReferralsRewardsAddModal';
import ManagerReferralsRewardsKPIs from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/components/ManagerReferralsRewardsKPIs';
import { ManagerReferralsRewardsSectionBoundary } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/components/ManagerReferralsRewardsSectionBoundary';
import ManagerReferralsRewardsTable from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/components/ManagerReferralsRewardsTable';
import { useManagerReferralsRewardsStore } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/state/useManagerReferralsRewardsStore';


/** @description Renders the ManagerReferralsRewardsMain component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (4 documented module/import dependencies).. @edge-case Preserves modal lifecycle. */
export default function ManagerReferralsRewardsMain() {
  const t = useTranslations('MANAGER_REFERRALS_REWARDS');

  const setIsAddModalOpen = useManagerReferralsRewardsStore((s) => s.setIsAddModalOpen);

  return (
    <div className="min-h-full pb-10 motion-safe:animate-in motion-safe:fade-in">
      {/* Header */}
      <div className="px-4 sm:px-6 pt-4 sm:pt-6 pb-0">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-page-title font-extrabold text-text-primary">{t("COPY_REFERRALS_REWARDS")}</h1>
            <p className="text-sm text-text-secondary mt-0.5">{t("COPY_TRACK_MEMBER_WORD_MOUTH_ACQUISITIONS_MANAGE_INCENTIVES")}</p>
          </div>
          <button
            className="shrink-0 min-h-11 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-xl text-sm font-semibold hover:bg-primary-hover shadow-card motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer w-full md:w-auto"
            data-testid="manager_referrals-manager-referrals-main-button-add-referral"
            aria-haspopup="dialog"
            onClick={() => setIsAddModalOpen(true)}
            type="button"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_LOG_NEW_REFERRAL_2")}
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        <ManagerReferralsRewardsSectionBoundary
          title={t('BOUNDARY_TITLE')}
          message={t('BOUNDARY_MESSAGE')}
          retryLabel={t('BOUNDARY_RETRY')}
        >
          <ManagerReferralsRewardsKPIs />
          <ManagerReferralsRewardsTable />
        </ManagerReferralsRewardsSectionBoundary>
      </div>

      <ManagerReferralsRewardsAddModal />
    </div>
  );
}
