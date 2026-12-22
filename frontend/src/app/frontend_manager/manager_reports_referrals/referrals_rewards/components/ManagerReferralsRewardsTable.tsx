// RESPONSIBILITY: Renders ManagerReferralsRewardsTable's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import Link from 'next/link';
import { Search, Check, IndianRupee, UserPlus, MessageCircle, X } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';
import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';
import CopyButton from '@/components/ui/CopyButton';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/constants/ManagerReferralsRewardsLocalEnvConfig';

import { MANAGER_REFERRALS_REWARDS_API, MANAGER_REFERRALS_REWARDS_ROUTES } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/config/manager_referrals_rewards.url_config';
import ManagerReferralsRewardsEmptyState from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/components/ManagerReferralsRewardsEmptyState';
import { MANAGER_REFERRAL_STATUS_JOINED, MANAGER_REFERRAL_STATUS_REJECTED, MANAGER_REFERRAL_REWARD_STATUS_PENDING, MANAGER_REFERRAL_REWARD_STATUS_CLAIMED } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/constants/manager_referrals_rewards.constants';
import { MANAGER_REFERRAL_STATUS_OPTIONS } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/constants/manager_referrals_rewards_filter.constants';
import { useManagerReferralsRewardsLogic } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/hooks/useManagerReferralsRewardsLogic';
import { ManagerReferralsRewardsFormatCurrency, ManagerReferralsRewardsMaskSensitiveData, ManagerReferralsRewardsFormatDate, ManagerReferralsRewardsDisplayValue } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsFormatters';

function getReferralStatusBadgeClass(status: string): string {
  if (status === MANAGER_REFERRAL_STATUS_JOINED) return 'bg-success-bg text-success-text';
  if (status === MANAGER_REFERRAL_STATUS_REJECTED) return 'bg-danger text-on-danger';
  return 'bg-warning-bg text-warning-text';
}

function getReferralStatusLabelKey(status: string): string {
  if (status === 'JOINED') return 'COPY_JOINED';
  if (status === 'REJECTED') return 'COPY_REJECTED';
  return 'COPY_PENDING';
}

function getRewardStatusLabelKey(rewardStatus: string): string {
  if (rewardStatus === 'CLAIMED') return 'COPY_CLAIMED';
  if (rewardStatus === 'PENDING') return 'COPY_PENDING';
  return 'COPY_NOT_APPLICABLE';
}




/** @description Renders the ManagerReferralsRewardsTable component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (8 documented module/import dependencies).. @edge-case Preserves loading state, empty state, error state. */
export default function ManagerReferralsRewardsTable() {
  const t = useTranslations('MANAGER_REFERRALS_REWARDS');
  const locale = useLocale();

  const { 
    referrals, isReferralsLoading, isReferralsError, reloadReferrals, errorMessage, 
    searchQuery, setSearchQuery, 
    statusFilter, setStatusFilter,
    hasActiveFilters, clearFilters,
    currentPage, setCurrentPage, totalPages,
    claimReward, isClaiming
  } = useManagerReferralsRewardsLogic();
  const localizedStatusOptions = MANAGER_REFERRAL_STATUS_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  return (
    <div className="bg-card border border-border rounded-2xl flex flex-col min-h-96 shadow-card overflow-hidden">
      {/* Header & Filters */}
      <div className="p-4 border-b border-border flex flex-col sm:flex-row justify-between gap-4 shrink-0 bg-overlay">
        <div className="relative w-full sm:w-72">
          <Search size={18} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary"/>
          <input className="min-h-11 w-full ps-9 pe-4 py-2 bg-input border border-border-input rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors" data-testid="manager_referrals-manager-referrals-main-input-text"
            type="text"
            placeholder={t("COPY_SEARCH_REFERRER_REFEREE")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
           aria-label={t("COPY_SEARCH_REFERRER_REFEREE")}/>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <div className="w-full sm:w-48">
            <ManagerSearchableDropdown dataTestId="manager_referrals-managerreferralstable-searchable-dropdown-1"
              value={statusFilter}
              onChange={(val) => setStatusFilter(String(val))}
              options={localizedStatusOptions}
              placeholder={t("COPY_FILTER_STATUS")}
             />
          </div>
          {hasActiveFilters && (
            <button type="button" onClick={clearFilters} data-testid="manager_referrals-toolbar-clear-filters" className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-lg border border-border-input bg-input text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              <X size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('COPY_CLEAR_FILTERS')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Body */}
      <div role="region" tabIndex={0} aria-label={t('COPY_REFERRALS_REWARDS')} className="flex-1 max-h-96 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
        {isReferralsLoading ? (
          <div role="status" aria-busy="true" aria-label={t("COPY_LOADING_REFERRALS")} className="p-4 space-y-3 motion-safe:animate-pulse">
            <span className="sr-only">{t("COPY_LOADING_REFERRALS")}</span>
            {(['ref-skel-1', 'ref-skel-2', 'ref-skel-3', 'ref-skel-4', 'ref-skel-5'] as const).map((key) => <div key={key} className="grid grid-cols-3 gap-4 border-b border-border py-4"><span className="h-4 rounded bg-input" /><span className="h-4 rounded bg-input" /><span className="h-4 rounded bg-input" /></div>)}
          </div>
        ) : isReferralsError ? (
          <div data-testid="manager_referrals-manager-referrals-main-status" role="alert" className="h-full flex flex-col items-center justify-center gap-3 text-center p-10">
            <p className="text-sm font-semibold text-danger-text">{errorMessage || t("TEXT_GENERIC_ERROR")}</p>
            <button className="min-h-11 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold motion-safe:transition-colors hover:bg-primary-hover motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer" data-testid="manager_referrals-manager-referrals-main-button-action" type="button" onClick={() => void reloadReferrals()} >{t("COPY_TRY_AGAIN_2")}</button>
          </div>
        ) : referrals.length === 0 ? (
          <ManagerReferralsRewardsEmptyState hasFilters={hasActiveFilters} onClearFilters={clearFilters} />
        ) : (
          <ManagerInfrastructureResponsiveTable labels={[t('COPY_REFERRER_MEMBER'), t('COPY_REFEREE_INQUIRY'), t('COPY_DATE'), t('COPY_INQUIRY_STATUS'), t('COPY_REWARD_STATUS'), t('COPY_ACTION')]}>
            <table className="w-full text-start text-sm whitespace-nowrap border-collapse">
              <thead className="sticky top-0 bg-surface-highlight border-b border-border text-text-secondary font-bold text-xs uppercase z-10">
                <tr>
                  <th className="sticky start-0 z-10 bg-surface-highlight border-e border-border px-6 py-4">{t("COPY_REFERRER_MEMBER")}</th>
                  <th className="px-6 py-4">{t("COPY_REFEREE_INQUIRY")}</th>
                  <th className="px-6 py-4">{t("COPY_DATE")}</th>
                  <th className="px-6 py-4">{t("COPY_INQUIRY_STATUS")}</th>
                  <th className="px-6 py-4">{t("COPY_REWARD_STATUS")}</th>
                  <th className="px-6 py-4 text-end">{t("COPY_ACTION")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {referrals.map((ref, mapIndex) => {
                  const canClaim = ref.status === MANAGER_REFERRAL_STATUS_JOINED && ref.rewardStatus === MANAGER_REFERRAL_REWARD_STATUS_PENDING;
                  const referrerSearchUrl = `${MANAGER_REFERRALS_REWARDS_ROUTES.UI.MEMBERS_DIRECTORY}?search=${encodeURIComponent(ref.referrerName)}`;
                  const enrollUrl = `${MANAGER_REFERRALS_REWARDS_ROUTES.UI.MEMBERS_DIRECTORY}?action=add_member&name=${encodeURIComponent(ref.refereeName)}&phone=${encodeURIComponent(ref.refereePhone.replace(/[\s-]/g, ''))}`;

                  return (
                    <tr key={ref.id} className="hover:bg-surface-hover motion-safe:transition-colors group">
                      <td className="sticky start-0 z-10 bg-card border-e border-border px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div>
                            <Link
                              href={referrerSearchUrl}
                              className="font-bold text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                              title={t('COPY_VIEW_IN_MEMBERS_DIRECTORY', { name: ref.referrerName })}
                            >
                              {ref.referrerName}
                            </Link>
                            <p className="text-xs text-text-secondary">{ref.referrerId}</p>
                          </div>
                          <CopyButton value={ref.referrerName} />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-medium text-text-primary">{ref.refereeName}</p>
                            <p className="text-xs text-text-secondary">{ManagerReferralsRewardsMaskSensitiveData(ref.refereePhone, 'phone')}</p>
                          </div>
                          {ref.refereePhone && (
                            <a
                              href={`${MANAGER_REFERRALS_REWARDS_API.INTEGRATIONS.WHATSAPP_WEB_BASE}/${ref.refereePhone.replace(/\D/g, '')}?text=${encodeURIComponent(t('COPY_WHATSAPP_REFERRAL_MESSAGE', { refereeName: ref.refereeName, referrerName: ref.referrerName }))}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-success-text hover:bg-success-bg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                              title={t('COPY_WHATSAPP_REFEREE', { name: ref.refereeName })}
                              aria-label={t('COPY_WHATSAPP_REFEREE', { name: ref.refereeName })}
                            >
                              <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-text-secondary">{ManagerReferralsRewardsFormatDate(ref.dateReferred, locale)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${getReferralStatusBadgeClass(ref.status)}`} data-testid={`manager_referrals-managerreferralstable-status-badge-${ref.id}`}>
                          {t(getReferralStatusLabelKey(ref.status))}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {ref.rewardStatus === 'N/A' ? (
                          <span className="text-text-secondary">{ManagerReferralsRewardsDisplayValue(ref.rewardStatus)}</span>
                        ) : (
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            ref.rewardStatus === MANAGER_REFERRAL_REWARD_STATUS_CLAIMED ? 'bg-success-bg text-success-text' : 'bg-warning-bg text-warning-text'
                          }`} data-testid={`manager_referrals-managerreferralstable-reward-badge-${ref.id}`}>
                            {t(getRewardStatusLabelKey(ref.rewardStatus))}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-end">
                        {ref.rewardStatus === MANAGER_REFERRAL_REWARD_STATUS_CLAIMED ? (
                          <span className="inline-flex items-center gap-1 text-success-text text-xs font-bold">
                            <Check size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_CLAIMED")}
                          </span>
                        ) : canClaim ? (
                          <button
                            className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 bg-primary-subtle text-primary-text rounded-lg text-xs font-bold hover:bg-primary hover:text-on-primary motion-safe:transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                            data-testid={`manager_referrals-referrals-managerreferralstable-button-claimed-${mapIndex}`}
                            onClick={() => claimReward(ref.id)}
                            disabled={isClaiming}
                            aria-busy={isClaiming}
                            type="button"
                          >
                            <IndianRupee size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_CLAIM")}{ManagerReferralsRewardsFormatCurrency(ref.rewardAmount ?? 0, ManagerEnvConfig.currencyCode, locale)}
                          </button>
                        ) : ref.status !== MANAGER_REFERRAL_STATUS_REJECTED ? (
                          <div className="inline-flex items-center gap-2 justify-end">
                            <span className="text-text-secondary text-xs italic">{t("COPY_AWAITING_JOIN")}</span>
                            <Link
                              href={enrollUrl}
                              className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                              data-testid={`manager_referrals-enroll-btn-${ref.id}`}
                            >
                              <UserPlus size={18} strokeWidth={2} aria-hidden="true" />
                              <span>{t('COPY_ENROLL')}</span>
                            </Link>
                          </div>
                        ) : (
                          <span className="text-text-secondary text-xs italic">{t("COPY_REJECTED")}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </ManagerInfrastructureResponsiveTable>
        )}
      </div>

      {/* Footer Pagination */}
      {referrals.length > 0 && (
        <div className="shrink-0 p-3 border-t border-border bg-card">
          <ManagerPagination data-testid="manager_referrals-managerreferralstable-managerpagination-2" 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      )}
    </div>
  );
}
