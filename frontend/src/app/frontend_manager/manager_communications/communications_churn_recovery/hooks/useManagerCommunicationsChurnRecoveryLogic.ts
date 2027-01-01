// DATA FLOW: URL/local UI state + verified session scope → feature hook → TanStack Query/Zustand → observable UI result.
'use client';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslations } from 'next-intl';

import {
  CANCELLATIONS_ITEMS_PER_PAGE,
  CANCELLATIONS_WIN_BACK_TEMPLATES,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_campaigns_shared.constants';
import { useManagerCommunicationsCampaignsChurnRecoveryMutations } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/hooks/useManagerCommunicationsChurnRecoveryMutations';
import { useManagerCommunicationsCampaignsChurnRecoveryQueries } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/hooks/useManagerCommunicationsChurnRecoveryQueries';
import { useManagerCommunicationsChurnRecoveryUrlState } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/hooks/useManagerCommunicationsChurnRecoveryUrlState';
import { useManagerCommunicationsCampaignsStore } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/state/useManagerCommunicationsChurnRecoveryStore';
import { getManagerCommunicationsChurnRecoveryErrorMessage } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/manager_communications_churn_recovery.domain_error';
import type { ChurnedMember, CommChannel, WinBackTemplateTier } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_communications_churn_recovery.types';

/**
 * @description Orchestrates churn-recovery queries, mutations, URL filters, scope-switch cleanup, and composer drawer lifecycle.
 * @dependencies Uses module-local URL, query, mutation, UI store, and safe domain-error utilities.
 * @edge-case Isolates KPI failures from table failures, clamps out-of-range page params, and resets UI state when session scope changes.
 */
export function useManagerCommunicationsCampaignsChurnRecoveryLogic() {
  const store = useManagerCommunicationsCampaignsStore();
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const {
    churnSearch,
    setChurnSearch,
    churnReasonFilter,
    setChurnReasonFilter,
    churnCurrentPage,
    setChurnCurrentPage,
    resetFilters,
  } = useManagerCommunicationsChurnRecoveryUrlState();

  const {
    scope,
    churnedMembers,
    churnLoading,
    churnError,
    churnErrorValue,
    churnKPIs,
    churnKPIsLoading,
    churnKPIsError,
    churnKPIError,
    retryMembers,
    retryKpis,
    retryChurn,
  } = useManagerCommunicationsCampaignsChurnRecoveryQueries();

  const scopeKey = `${scope.tenantId ?? 'anon-tenant'}|${scope.branchId ?? 'all'}|${scope.userId ?? 'anon'}`;
  const prevScopeKeyRef = useRef(scopeKey);
  const resetUi = store.resetChurnRecoveryUi;

  // EFFECT: Reset transient composer selection whenever the authenticated tenant/branch/user scope switches.
  useEffect(() => {
    if (prevScopeKeyRef.current !== scopeKey) {
      prevScopeKeyRef.current = scopeKey;
      resetUi();
    }
  }, [resetUi, scopeKey]);

  const { winBackMutation, sendWinBackMessage, submitError, clearSubmitError } =
    useManagerCommunicationsCampaignsChurnRecoveryMutations(store.closeChurnComposer, scope);

  const errorMessage = churnErrorValue
    ? getManagerCommunicationsChurnRecoveryErrorMessage(churnErrorValue, t('TEXT_GENERIC_ERROR'))
    : '';
  const kpisErrorMessage = churnKPIError
    ? getManagerCommunicationsChurnRecoveryErrorMessage(churnKPIError, t('TEXT_GENERIC_ERROR'))
    : '';

  const filteredMembers = useMemo(() => {
    const query = churnSearch.trim().toLowerCase();
    return churnedMembers.filter((m: ChurnedMember) => {
      const matchSearch = !query || m.name.toLowerCase().includes(query);
      const matchReason = churnReasonFilter === 'all' || m.reason === churnReasonFilter;
      return matchSearch && matchReason;
    });
  }, [churnedMembers, churnSearch, churnReasonFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / CANCELLATIONS_ITEMS_PER_PAGE));
  const effectiveCurrentPage = Math.min(churnCurrentPage, totalPages);
  const paginatedMembers = filteredMembers.slice(
    (effectiveCurrentPage - 1) * CANCELLATIONS_ITEMS_PER_PAGE,
    effectiveCurrentPage * CANCELLATIONS_ITEMS_PER_PAGE,
  );
  const hasActiveFilters = Boolean(churnSearch.trim()) || churnReasonFilter !== 'all';

  const getTemplateTier = useCallback((daysSinceExit: number): WinBackTemplateTier => {
    if (daysSinceExit <= 7) return '7_days';
    if (daysSinceExit <= 30) return '30_days';
    return '90_days';
  }, []);

  const handleOpenComposer = useCallback((memberId: string) => {
    clearSubmitError();
    store.openChurnComposer(memberId);
  }, [clearSubmitError, store]);

  const handleCloseComposer = useCallback(() => {
    clearSubmitError();
    store.closeChurnComposer();
  }, [clearSubmitError, store]);

  const handleSendWinBack = useCallback((
    member: ChurnedMember,
    channel: CommChannel,
    templateTier: WinBackTemplateTier,
    message: string,
    subject: string,
  ) => {
    sendWinBackMessage({
      memberId: member.memberId,
      memberName: member.name,
      phone: member.phone,
      email: member.email,
      channel,
      templateTier,
      message,
      subject,
    });
  }, [sendWinBackMessage]);

  const selectedMember = useMemo(
    () => churnedMembers.find((m: ChurnedMember) => m.memberId === store.selectedChurnedMemberId) ?? null,
    [churnedMembers, store.selectedChurnedMemberId],
  );

  return {
    churnKPIs, churnKPIsLoading, churnKPIsError, kpisErrorMessage, retryKpis,
    totalMembersCount: churnedMembers.length,
    paginatedMembers, filteredMembers, hasActiveFilters,
    isPending: churnLoading, isError: churnError, errorMessage,
    totalPages, retryMembers, retryChurn,
    churnSearch, setChurnSearch, churnReasonFilter, setChurnReasonFilter, resetFilters,
    churnCurrentPage: effectiveCurrentPage, setChurnCurrentPage,
    isChurnComposerOpen: store.isChurnComposerOpen,
    openChurnComposer: handleOpenComposer,
    closeChurnComposer: handleCloseComposer,
    selectedMember, handleSendWinBack, submitError, clearSubmitError,
    isSending: winBackMutation.isPending,
    getTemplateTier,
    CANCELLATIONS_WIN_BACK_TEMPLATES,
  };
}
