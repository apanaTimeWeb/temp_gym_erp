// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_members/members_directory/constants/ManagerMembersDirectoryLocalEnvConfig';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalDomainError';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalGetErrorMessage';

import { ManagerMembersDirectoryApi } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { MANAGER_MEMBERS_DIRECTORY_STATUS_EXPIRED } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory.constants';
import { ManagerMembersDirectoryQueryKeys } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import { ManagerMembersDirectoryMessageTemplates as MSG_TEMPLATES } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryMessageTemplates';
import { useManagerMembersDirectoryAddDeepLink } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryAddDeepLink';
import { useManagerMembersDirectoryMutations } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryMutations';
import { useManagerMembersDirectoryPrintLogic } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryPrintLogic';
import { useFetchMember, useFetchPlans } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryQueries';
import { useManagerMembersDirectoryUrlState } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryUrlState';
import { useManagerMembersDirectoryUiStore } from '@/app/frontend_manager/manager_members/members_directory/state/useManagerMembersDirectoryUiStore';
import { downloadManagerMembersDirectoryCsv, printManagerMembersDirectoryPdf } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryExportUtils';
import { ManagerMembersDirectoryFormatCurrency } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryFormatters';
import type { ManagerMembersDirectoryMessageType } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory_message.types';
import type { Member, ManagerMembersDirectoryViewModel, ExportFormat } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory.types';

/** @description Builds the members-directory view model by coordinating URL state, tenant-scoped member cache state, local UI state, mutations, messaging, printing, and exports. */
export function useManagerMembersDirectoryLogic(): ManagerMembersDirectoryViewModel {
  const urlState = useManagerMembersDirectoryUrlState();
  const locale = useLocale();
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const ui = useManagerMembersDirectoryUiStore();
  const { setSelectedMemberId, setEditId, setEditData, setShowAddModal, setMsgModal, showToast, hideToast, closeMsg, openAdd, openEdit } = ui;
  const { searchParams, clearUrlParams, setMemberProfileView } = urlState;
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
  const { data: plans = [], isPending: isPlansPending } = useFetchPlans();
  const activeMemberId = urlState.memberProfileId ?? ui.selectedMemberId;
  const { data: selectedMember = null } = useFetchMember(activeMemberId);

  const setSelectedMember = useCallback((member: Member | null) => {
    if (member) queryClient.setQueryData(ManagerMembersDirectoryQueryKeys.detail(member.id, scope), member);
    setSelectedMemberId(member?.id ?? null);
  }, [queryClient, scope, setSelectedMemberId]);

  const openMemberProfile = useCallback((member: Member) => {
    queryClient.setQueryData(ManagerMembersDirectoryQueryKeys.detail(member.id, scope), member);
    setSelectedMemberId(member.id);
    setMemberProfileView(member.id);
  }, [queryClient, scope, setMemberProfileView, setSelectedMemberId]);

  const closeMemberProfile = useCallback(() => {
    setSelectedMemberId(null);
    setMemberProfileView(null);
  }, [setMemberProfileView, setSelectedMemberId]);

  useManagerMembersDirectoryAddDeepLink({ searchParams, plans, isPlansPending, setEditId, setEditData, setShowAddModal, clearUrlParams });

  const { saveMember, deleteMember, assignDiet, assignWorkout, renewMember, recordPayment, freezeMember, toggleSuspend, assignTrainer } = useManagerMembersDirectoryMutations(
    showToast, selectedMember, setSelectedMember, ui.editId, setShowAddModal, ui.setShowRenewModal, ui.setShowPaymentModal
  );

  const exportMembers = useCallback(async (format: ExportFormat) => {
    try {
      const response = await ManagerMembersDirectoryApi.exportMembersReport({
        search: urlState.debouncedSearch, status: urlState.statusFilter, gender: urlState.genderFilter,
        ...(urlState.planFilter && urlState.planFilter !== 'All' ? { planId: urlState.planFilter } : {}),
        expiryFrom: urlState.expiryFrom, expiryTo: urlState.expiryTo, sortBy: urlState.sortColumn, sortOrder: urlState.sortDirection,
      });
      if (!response.success || !response.data) {
        showToast(ManagerInfrastructureGetErrorMessage(new ManagerInfrastructureDomainError(response.message), t('COPY_EXPORT_FAILED')), 'error');
        return;
      }
      if (format === 'csv') downloadManagerMembersDirectoryCsv(response.data.members, locale);
      else printManagerMembersDirectoryPdf(response.data.members, locale);
    } catch (err) {
      showToast(ManagerInfrastructureGetErrorMessage(err, t('COPY_EXPORT_FAILED')), 'error');
    }
  }, [locale, showToast, t, urlState.debouncedSearch, urlState.statusFilter, urlState.genderFilter, urlState.planFilter, urlState.expiryFrom, urlState.expiryTo, urlState.sortColumn, urlState.sortDirection]);

  const { handlePrint, handleSharePaymentWhatsApp } = useManagerMembersDirectoryPrintLogic(selectedMember, showToast);

  const openMsg = useCallback((m: Member, type: ManagerMembersDirectoryMessageType) => {
    const formattedPending = ManagerMembersDirectoryFormatCurrency(m.pendingAmount, ManagerEnvConfig.currencyCode, locale);
    const tpl = m.status === MANAGER_MEMBERS_DIRECTORY_STATUS_EXPIRED
      ? MSG_TEMPLATES.EXPIRED(m.name)
      : m.pendingAmount > 0 ? MSG_TEMPLATES.PENDING(m.name, formattedPending) : MSG_TEMPLATES.DEFAULT(m.name);
    setMsgModal({ open: true, type, recipient: { name: m.name, phone: m.phone, email: m.email }, message: tpl });
  }, [locale, setMsgModal]);

  const hasActiveFilters = Boolean(urlState.search.trim() || urlState.statusFilter !== 'All' || urlState.genderFilter !== 'All' || urlState.planFilter !== 'All' || urlState.expiryFrom || urlState.expiryTo);
  const clearFilters = useCallback(() => {
    ui.setSearch('');
    clearUrlParams(['status', 'gender', 'plan', 'expiryFrom', 'expiryTo', 'page']);
  }, [clearUrlParams, ui]);

  return {
    ...urlState, toast: ui.toast, showToast, hideToast, hasActiveFilters, clearFilters,
    selectedMember, setSelectedMember, openMemberProfile, closeMemberProfile, isMemberProfileView: urlState.view === 'member-profile', profileTab: ui.profileTab, setProfileTab: ui.setProfileTab,
    showAddModal: ui.showAddModal, setShowAddModal: ui.setShowAddModal, editId: ui.editId, editData: ui.editData,
    showRenewModal: ui.showRenewModal, setShowRenewModal: ui.setShowRenewModal, showPaymentModal: ui.showPaymentModal, setShowPaymentModal: ui.setShowPaymentModal, openAdd, openEdit,
    saveMember: async (data, idempotencyKey) => { await saveMember(data, idempotencyKey); },
    deleteMember: async (id) => { await deleteMember(id); },
    assignDiet: async (memberId, diet) => { await assignDiet(memberId, diet); },
    assignWorkout: async (memberId, workout) => { await assignWorkout(memberId, workout); },
    renewMember: async (data, key) => { await renewMember(data, key); },
    recordPayment: async (data, key) => { await recordPayment(data, key); },
    freezeMember: async (frozen, until) => { await freezeMember(frozen, until); },
    toggleSuspend: async (suspend) => { await toggleSuspend(suspend); },
    assignTrainer: async (memberId, trainerId, trainerName, isPT) => { await assignTrainer(memberId, trainerId, trainerName, isPT); },
    msgModal: ui.msgModal, openMsg, closeMsg, printData: ui.printData, handlePrint, handleSharePaymentWhatsApp, setPrintData: ui.setPrintData, exportMembers,
  };
}
