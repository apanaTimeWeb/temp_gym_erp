// RESPONSIBILITY: Renders ManagerReferralsRewardsKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { Users, UserCheck, Gift, CheckCircle, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerStatCard from '@/components/ui/manager_stat_card/ManagerStatCard';
import { useDateRangeSuffix } from '@/lib/useDateRangeSuffix';

import { MANAGER_REFERRALS_REWARDS_ROUTES } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/config/manager_referrals_rewards.url_config';
import { useManagerReferralsRewardsLogic } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/hooks/useManagerReferralsRewardsLogic';
import { ManagerReferralsRewardsFormatNumber } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsFormatters';


/** @description Display 4 key referral stats using ManagerStatCard. @dependencies Local dependencies are owned by this feature module (3 documented module/import dependencies).. @edge-case Preserves loading state. */
export default function ManagerReferralsRewardsKPIs() {
  const t = useTranslations('MANAGER_REFERRALS_REWARDS');
  const locale = useLocale();
  const { kpis, isKpisLoading, isKpisError, reloadKpis } = useManagerReferralsRewardsLogic();
  const dateSuffix = useDateRangeSuffix();

  if (isKpisLoading) {
    return (
      <div role="status" aria-busy="true" aria-label={t('COPY_LOADING_REFERRALS')} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 motion-safe:animate-pulse">
        {(['referral-kpi-skeleton-1', 'referral-kpi-skeleton-2', 'referral-kpi-skeleton-3', 'referral-kpi-skeleton-4'] as const).map((key) => (
          <div key={key} className="bg-card h-28 rounded-2xl border border-border" />
        ))}
      </div>
    );
  }

  if (isKpisError || !kpis) {
    return (
      <div role="alert" data-testid="manager_referrals-kpis-error" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
        <span>{t('TEXT_GENERIC_ERROR')}</span>
        <button type="button" data-testid="manager_referrals-kpis-retry" onClick={() => void reloadKpis()} className="inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('COPY_TRY_AGAIN_2')}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <ManagerStatCard 
        title={t("TEXT_KPI_TOTAL_REFERRALS") + dateSuffix} 
        value={ManagerReferralsRewardsFormatNumber(kpis.totalReferrals, locale)} 
        icon={Users} 
        change={undefined}
        iconBg="bg-primary-subtle"
        iconColor="text-primary-text"
      />
      <ManagerStatCard 
        title={t("TEXT_KPI_CONVERTED_MEMBERS") + dateSuffix} 
        value={ManagerReferralsRewardsFormatNumber(kpis.totalConverted, locale)} 
        icon={UserCheck} 
        change={undefined}
        iconBg="bg-success-bg"
        iconColor="text-success-text"
        href={MANAGER_REFERRALS_REWARDS_ROUTES.UI.MEMBERS_DIRECTORY}
      />
      <ManagerStatCard 
        title={t("TEXT_KPI_PENDING_REWARDS") + dateSuffix} 
        value={ManagerReferralsRewardsFormatNumber(kpis.pendingRewards, locale)} 
        icon={Gift} 
        change={kpis.pendingRewards > 5 ? t('TEXT_KPI_ACTION_NEEDED') : undefined}
        changeType={kpis.pendingRewards > 5 ? 'down' : 'neutral'}
        iconBg="bg-warning-bg"
        iconColor="text-warning-text"
      />
      <ManagerStatCard 
        title={t("TEXT_KPI_CLAIMED_REWARDS") + dateSuffix} 
        value={ManagerReferralsRewardsFormatNumber(kpis.claimedRewards, locale)} 
        icon={CheckCircle} 
        iconBg="bg-primary-subtle"
        iconColor="text-primary-text"
      />
    </div>
  );
}
