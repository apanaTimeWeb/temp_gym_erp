"use client";
// RESPONSIBILITY: Owns Finance staff-ledger selection, server query state, and ledger sorting for the Admin Finance ledger view.
// DATA FLOW: Finance API ledger response → useAdminFinanceStaffLedgerManagementLedgerLogic → AdminFinanceStaffLedgerManagementLedgerTable.

import { ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS, isSameStaffLedgerTenantScope } from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/constants/AdminFinanceStaffLedgerManagementQueryKeys';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { AdminFinanceStaffLedgerManagementApi } from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/api/admin_finance_staff_ledger_management_api';
import { useAdminFinanceStaffLedgerManagementViewModel } from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/hooks/useAdminFinanceStaffLedgerManagementViewModel';
import type { AdminFinanceStaffLedgerManagementLedgerSortDirection, AdminFinanceStaffLedgerManagementLedgerSortKey, LedgerEntry, Staff } from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/types/AdminFinanceStaffLedgerManagementTypes';
/** @description useAdminFinanceStaffLedgerManagementLedgerLogic: Owns Finance staff-ledger selection, server query state, and ledger sorting for the Admin Finance ledger view. @dependencies Consumes AdminFinanceStaffLedgerManagementQueryKeys, AdminFinanceStaffLedgerManagementApi, useAdminFinanceStaffLedgerManagementViewModel, AdminFinanceStaffLedgerManagementTypes. @edge-case Preserves documented loading, empty, error, permission, and recovery behavior without owning presentation. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminFinanceStaffLedgerManagementLedgerLogic() {
  const { staff, showToast, tenantScope, status: staffStatus, error: staffError, retryStaff } = useAdminFinanceStaffLedgerManagementViewModel();
  const errorText = useTranslations('admin_finance_staff_ledger_management')('errorRetryText');
  const searchParams = useSearchParams();
  const selectedBranchId = searchParams.get('branchId') || 'all';
  const urlStaffId = searchParams.get('staffId') ?? '';
  const urlSearch = (searchParams.get('search') ?? '').trim().toLowerCase();
  const urlKey = `${urlStaffId}::${urlSearch}`;
  const [selectionState, setSelectionState] = useState<{ manualStaffId: string; urlKeyWhenSelected: string }>({ manualStaffId: '', urlKeyWhenSelected: '' });
  const [sortKey, setSortKey] = useState<AdminFinanceStaffLedgerManagementLedgerSortKey>('date');
  const [sortDir, setSortDir] = useState<AdminFinanceStaffLedgerManagementLedgerSortDirection>('desc');

  const urlMatchedStaffId = useMemo(() => {
    if (staff.length === 0 || (!urlStaffId && !urlSearch)) return '';
    const matched = urlStaffId
      ? staff.find((member) => member.id === urlStaffId)
      : staff.find((member) => member.name.toLowerCase().includes(urlSearch));
    return matched?.id ?? '';
  }, [staff, urlStaffId, urlSearch]);

  const hasValidManual = Boolean(selectionState.manualStaffId) && staff.some((member) => member.id === selectionState.manualStaffId);
  const selectedStaffId = staff.length === 0
    ? ''
    : hasValidManual && selectionState.urlKeyWhenSelected === urlKey
      ? selectionState.manualStaffId
      : urlMatchedStaffId || (hasValidManual ? selectionState.manualStaffId : (staff[0]?.id ?? ''));

  const setSelectedStaffId = (staffId: string) => {
    setSelectionState({ manualStaffId: staffId, urlKeyWhenSelected: urlKey });
  };

  const resolvedScope = useMemo(
    () => tenantScope ?? { branchId: selectedBranchId },
    [tenantScope, selectedBranchId],
  );

  const ledgerQuery = useQuery({
    queryKey: ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS.scopedKey(resolvedScope, 'ledger', selectedStaffId),
    queryFn: () => AdminFinanceStaffLedgerManagementApi.fetchLedger(selectedStaffId),
    enabled: Boolean(selectedStaffId),
    placeholderData: (previousData, previousQuery) =>
      isSameStaffLedgerTenantScope(previousQuery?.queryKey, resolvedScope) ? previousData : undefined,
  });

// EFFECT: Surfaces a safe localized error toast if the ledger fetch fails.
  useEffect(() => {
    if (ledgerQuery.error) showToast(errorText, 'error', 'hr-ledger-error');
  }, [ledgerQuery.error, showToast, errorText]);

  const selectedStaff = staff.find((member) => member.id === selectedStaffId) ?? null;
  const sortedLedger = useMemo<LedgerEntry[]>(() => {
    const ledger = ledgerQuery.data?.data ?? [];
    return [...ledger].sort((a, b) => {
      const aValue = a[sortKey];
      const bValue = b[sortKey];
      const result = typeof aValue === 'number' && typeof bValue === 'number'
        ? aValue - bValue
        : String(aValue ?? '').localeCompare(String(bValue ?? ''), undefined, { numeric: true });
      return sortDir === 'asc' ? result : -result;
    });
  }, [ledgerQuery.data?.data, sortKey, sortDir]);

  const handleSort = (key: AdminFinanceStaffLedgerManagementLedgerSortKey) => {
    if (sortKey === key) {
      setSortDir((current) => current === 'asc' ? 'desc' : 'asc');
      return;
    }
    setSortKey(key);
    setSortDir('desc');
  };

  const staffOptions = useMemo(() => staff.map((member: Staff) => ({ value: member.id, label: `${member.name} (${member.role})` })), [staff]);

  return {
    selectedStaffId,
    setSelectedStaffId,
    selectedStaff,
    staffOptions,
    sortedLedger,
    loading: Boolean(selectedStaffId) && ledgerQuery.isPending,
    retryLedger: ledgerQuery.refetch,
    error: ledgerQuery.error ? errorText : '',
    staffStatus,
    staffError,
    retryStaff,
    sortKey,
    sortDir,
    handleSort,
  };
}
