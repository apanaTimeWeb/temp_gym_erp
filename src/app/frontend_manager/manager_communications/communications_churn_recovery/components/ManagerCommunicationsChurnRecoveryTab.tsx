// RESPONSIBILITY: Renders ManagerCommunicationsChurnRecoveryTab's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useTranslations } from 'next-intl';

import ManagerCommunicationsCampaignsChurnRecoveryComposer from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryComposer';
import ManagerCommunicationsCampaignsChurnRecoveryKPIs from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryKPIs';
import ManagerCommunicationsCampaignsChurnRecoveryTable from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryTable';
import { useManagerCommunicationsCampaignsChurnRecoveryLogic } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/hooks/useManagerCommunicationsChurnRecoveryLogic';

/** @description Renders the ManagerCommunicationsCampaignsChurnRecoveryTab component for its owning Manager frontend boundary. @dependencies Module-owned logic hook, KPI strip, table, and composer drawer. @edge-case Preserves loading, error recovery, drawer lifecycle, and empty states. */
export default function ManagerCommunicationsCampaignsChurnRecoveryTab() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  const {
    churnKPIs,
    paginatedMembers,
    filteredMembers,
    isPending,
    isError,
    errorMessage,
    totalPages,
    retryChurn,
    churnSearch,
    setChurnSearch,
    churnReasonFilter,
    setChurnReasonFilter,
    churnCurrentPage,
    setChurnCurrentPage,
    isChurnComposerOpen,
    openChurnComposer,
    closeChurnComposer,
    selectedMember,
    handleSendWinBack,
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

      <ManagerCommunicationsCampaignsChurnRecoveryKPIs kpis={churnKPIs} />

      <ManagerCommunicationsCampaignsChurnRecoveryTable
        data-testid="manager_communications-managercommunicationschurnrecoverytab-managercommunicationschurnrecoverytable-1"
        members={paginatedMembers}
        allFilteredCount={filteredMembers.length}
        isPending={isPending}
        isError={isError}
        errorMessage={errorMessage}
        churnSearch={churnSearch}
        onSearchChange={setChurnSearch}
        churnReasonFilter={churnReasonFilter}
        onReasonFilterChange={setChurnReasonFilter}
        currentPage={churnCurrentPage}
        totalPages={totalPages}
        onPageChange={setChurnCurrentPage}
        onOpenComposer={openChurnComposer}
        onRetry={() => { void retryChurn(); }}
      />

      <ManagerCommunicationsCampaignsChurnRecoveryComposer
        data-testid="manager_communications-managercommunicationschurnrecoverytab-managercommunicationschurnrecoverycomposer-2"
        member={selectedMember}
        isOpen={isChurnComposerOpen}
        onClose={closeChurnComposer}
        onSend={handleSendWinBack}
        isSending={isSending}
        defaultTier={defaultTier}
      />
    </div>
  );
}
