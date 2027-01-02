"use client";
// RESPONSIBILITY: Finance-owned payroll workflow server state only; staff CRUD stays in admin_hr/hr_staff_management.
// DATA FLOW: URL-backed filters + tenant scope -> TanStack Query -> module-local API contract -> Finance-owned workflow.

import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { AdminFinancePayrollManagementApi } from '@/app/frontend_admin/admin_finance/finance_payroll_management/api/admin_finance_payroll_management_api';
import { ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS, type AdminFinancePayrollQueryTenantScope } from '@/app/frontend_admin/admin_finance/finance_payroll_management/constants/AdminFinancePayrollManagementQueryKeys';
import { useAdminFinancePayrollManagementPayrollMutations } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementPayrollMutations';
import { useAdminFinancePayrollManagementUrlState } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementUrlState';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_finance/finance_payroll_management/state/useAdminFinancePayrollManagementToastStore';
import type { AdminFinancePayrollManagementLogicUiInputs } from '@/app/frontend_admin/admin_finance/finance_payroll_management/types/AdminFinancePayrollManagementLogicUiInputsTypes';
import type { FinancePayrollServerState, Staff } from '@/app/frontend_admin/admin_finance/finance_payroll_management/types/AdminFinancePayrollManagementTypes';

export function isSamePayrollTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminFinancePayrollQueryTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 2) return false;
  const candidate = previousQueryKey[1];
  if (!candidate || typeof candidate !== 'object') return false;
  const prev = candidate as { tenantId?: unknown; userId?: unknown };
  return (
    prev.tenantId === (currentScope.tenantId ?? 'anonymous') &&
    prev.userId === (currentScope.userId ?? 'anonymous')
  );
}

/** Server-state coordinator for payroll only with tenant-scoped cache keys. */
export function useAdminFinancePayrollManagementLogic(uiInputs: AdminFinancePayrollManagementLogicUiInputs): FinancePayrollServerState {
  const { showToast } = useAdminNavigationLayoutToastStore();
  const t = useTranslations();
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminFinancePayrollQueryTenantScope>(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }),
    [user?.tenantId, user?.id],
  );
  const safeRequestFailure = t('hr.AdminAuditRepair.requestFailed');
  const { debouncedSearch, roleFilter, branchFilter, currentPage, payrollMonth, staffSortKey, staffSortDir, payrollSortKey, payrollSortDir } = useAdminFinancePayrollManagementUrlState();
  const selectedBranchId = useSearchParams().get('branchId') || 'all';

  const staffFilters = { search: debouncedSearch, page: currentPage, role: roleFilter, branch: branchFilter, branchId: selectedBranchId, sortKey: staffSortKey, sortDir: staffSortDir };
  const staffQuery = useQuery({
    queryKey: ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS.scopedKey(tenantScope, 'staff', staffFilters),
    queryFn: () => {
      const params: Record<string, string> = { search: debouncedSearch, page: String(currentPage), branchId: selectedBranchId, sortKey: staffSortKey, sortDir: staffSortDir, limit: '10' };
      if (roleFilter !== 'All') params.role = roleFilter;
      if (branchFilter !== 'All') params.branch = branchFilter;
      return AdminFinancePayrollManagementApi.fetchStaff(params);
    },
    placeholderData: (previousData, previousQuery) =>
      isSamePayrollTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const payrollFilters = { search: debouncedSearch, page: currentPage, month: payrollMonth, branchId: selectedBranchId, sortKey: payrollSortKey, sortDir: payrollSortDir };
  const payrollQuery = useQuery({
    queryKey: ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS.scopedKey(tenantScope, 'payroll', payrollFilters),
    queryFn: () => AdminFinancePayrollManagementApi.fetchPayrolls({ search: debouncedSearch, page: String(currentPage), month: payrollMonth, branchId: selectedBranchId, sortKey: payrollSortKey, sortDir: payrollSortDir, limit: '10' }),
    placeholderData: (previousData, previousQuery) =>
      isSamePayrollTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const summaryQuery = useQuery({
    queryKey: ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS.scopedKey(tenantScope, 'summary', selectedBranchId),
    queryFn: () => AdminFinancePayrollManagementApi.fetchSummary(selectedBranchId),
    placeholderData: (previousData, previousQuery) =>
      isSamePayrollTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const staff: Staff[] = staffQuery.data?.data?.staff ?? [];
  const payrolls = payrollQuery.data?.data?.payrolls ?? [];
  const mutations = useAdminFinancePayrollManagementPayrollMutations(staff, payrolls, uiInputs.setShowPayrollModal, showToast);
  const loadAll = useCallback(async () => { await Promise.all([staffQuery.refetch(), payrollQuery.refetch(), summaryQuery.refetch()]); }, [staffQuery, payrollQuery, summaryQuery]);

  // EFFECT: Surface safe localized error notifications without exposing raw transport details.
  useEffect(() => {
    if (staffQuery.error) showToast(safeRequestFailure, 'error', 'finance-payroll-staff-query-error');
    if (payrollQuery.error) showToast(safeRequestFailure, 'error', 'finance-payroll-query-error');
    if (summaryQuery.error) showToast(safeRequestFailure, 'error', 'finance-payroll-summary-query-error');
  }, [staffQuery.error, payrollQuery.error, summaryQuery.error, showToast, safeRequestFailure]);

  return {
    staff, totalStaff: staffQuery.data?.data?.total ?? 0, payrolls, totalPayrolls: payrollQuery.data?.data?.total ?? 0,
    summary: summaryQuery.data?.data ?? null, status: staffQuery.status, error: staffQuery.error ? safeRequestFailure : '',
    payrollStatus: payrollQuery.status, payrollError: payrollQuery.error ? safeRequestFailure : '',
    summaryStatus: summaryQuery.status, summaryError: summaryQuery.error ? safeRequestFailure : '',
    retryStaff: staffQuery.refetch, retryPayroll: payrollQuery.refetch, retrySummary: summaryQuery.refetch,
    saving: mutations.isPending, loadAll, savePayroll: mutations.savePayroll, markPayrollPaid: mutations.markPayrollPaid, reversePayroll: mutations.reversePayroll,
  };
}
