// RESPONSIBILITY: Renders ManagerCommunicationsChurnRecoveryTab's feature UI with section-level error isolation; it does not own API transport or business rules.
'use client';
import { useTranslations } from 'next-intl';

import ManagerCommunicationsCampaignsChurnRecoveryComposer from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryComposer';
import ManagerCommunicationsCampaignsChurnRecoveryKPIs from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryKPIs';
import ManagerCommunicationsChurnRecoverySectionBoundary from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoverySectionBoundary';
import ManagerCommunicationsCampaignsChurnRecoveryTable from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryTable';
import { useManagerCommunicationsCampaignsChurnRecoveryLogic } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/hooks/useManagerCommunicationsChurnRecoveryLogic';

/** @description Orchestrates KPI summary cards, filterable churned-members table, and win-back composer drawer with independent failure boundaries. @dependencies Module-owned logic hook, section boundaries, KPI strip, table, and composer drawer. @edge-case KPI failure never disables the table and table failure never hides KPIs. */
export default function ManagerCommunicationsCampaignsChurnRecoveryTab() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  const {
    churnKPIs,
    churnKPIsLoading,
    churnKPIsError,
    kpisErrorMessage,
    retryKpis,
    totalMembersCount,
    paginatedMembers,
    filteredMembers,
    hasActiveFilters,
    isPending,
    isError,
    errorMessage,
    totalPages,
    retryMembers,
    churnSearch,
    setChurnSearch,
    churnReasonFilter,
    setChurnReasonFilter,
    resetFilters,
    churnCurrentPage,
    setChurnCurrentPage,
    isChurnComposerOpen,
    openChurnComposer,
    closeChurnComposer,
    selectedMember,
    handleSendWinBack,
    submitError,
    clearSubmitError,
    isSending,
    getTemplateTier,
  } = useManagerCommunicationsCampaignsChurnRecoveryLogic();

  const defaultTier = selectedMember ? getTemplateTier(selectedMember.daysSinceExit) : '30_days';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-text-primary">{t('COPY_MEMBER_RECOVERY_WIN_BACK')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('COPY_TARGET_EXITED_MEMBERS_PERSONALISED_WIN_BACK_CAMPAIGNS_RE_ENGAGE')}</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-danger-bg border border-danger text-danger-text text-xs font-medium self-start sm:self-auto">
          {t('COPY_CHURNED_MEMBERS_FOUND', { count: filteredMembers.length })}
        </div>
      </div>

      <ManagerCommunicationsChurnRecoverySectionBoundary
        sectionName="kpis"
        fallbackMessage={t('COPY_CHURN_KPI_ERROR')}
        retryLabel={t('COPY_RETRY')}
      >
        <ManagerCommunicationsCampaignsChurnRecoveryKPIs
          kpis={churnKPIs}
          isLoading={churnKPIsLoading}
          isError={churnKPIsError}
          errorMessage={kpisErrorMessage}
          onRetry={() => { void retryKpis(); }}
        />
      </ManagerCommunicationsChurnRecoverySectionBoundary>

      <ManagerCommunicationsChurnRecoverySectionBoundary
        sectionName="members-table"
        fallbackMessage={t('TEXT_GENERIC_ERROR')}
        retryLabel={t('COPY_RETRY')}
      >
        <ManagerCommunicationsCampaignsChurnRecoveryTable
          data-testid="manager_communications-managercommunicationschurnrecoverytab-managercommunicationschurnrecoverytable-1"
          members={paginatedMembers}
          allFilteredCount={filteredMembers.length}
          totalMembersCount={totalMembersCount}
          hasActiveFilters={hasActiveFilters}
          isPending={isPending}
          isError={isError}
          errorMessage={errorMessage}
          churnSearch={churnSearch}
          onSearchChange={setChurnSearch}
          churnReasonFilter={churnReasonFilter}
          onReasonFilterChange={setChurnReasonFilter}
          onResetFilters={resetFilters}
          currentPage={churnCurrentPage}
          totalPages={totalPages}
          onPageChange={setChurnCurrentPage}
          onOpenComposer={openChurnComposer}
          onRetry={() => { void retryMembers(); }}
        />
      </ManagerCommunicationsChurnRecoverySectionBoundary>

      <ManagerCommunicationsCampaignsChurnRecoveryComposer
        data-testid="manager_communications-managercommunicationschurnrecoverytab-managercommunicationschurnrecoverycomposer-2"
        member={selectedMember}
        isOpen={isChurnComposerOpen}
        onClose={closeChurnComposer}
        onSend={handleSendWinBack}
        isSending={isSending}
        defaultTier={defaultTier}
        submitError={submitError}
        onClearSubmitError={clearSubmitError}
      />
    </div>
  );
}
