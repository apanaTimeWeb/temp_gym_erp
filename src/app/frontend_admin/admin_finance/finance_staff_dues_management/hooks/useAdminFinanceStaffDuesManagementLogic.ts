"use client";
// RESPONSIBILITY: Finance-owned dues workflow server state only; Finance staff CRUD is owned by admin_hr/hr_staff_management.
// DATA FLOW: URL-backed staff filters -> TanStack Query -> module-local API contract -> Finance-owned workflow.

import { useCallback, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_FINANCE_STAFF_DUES_MANAGEMENT_QUERY_KEYS, isSameStaffDuesTenantScope } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/constants/AdminFinanceStaffDuesManagementQueryKeys';
import { AdminFinanceStaffDuesManagementApi } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/api/admin_finance_staff_dues_management_api';
import { useAdminFinanceStaffDuesManagementUrlState } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/hooks/useAdminFinanceStaffDuesManagementUrlState';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/state/useAdminFinanceStaffDuesManagementToastStore';
import type { FinanceStaffDuesServerState } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/types/AdminFinanceStaffDuesManagementTypes';
import { useAdminFinanceStaffDuesManagementDuePaymentMutation } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/hooks/useAdminFinanceStaffDuesManagementDuePaymentMutation';

/** Server-state coordinator for the Finance-owned dues workflow. Only the relevant mutation and supporting read queries are active here. */
export function useAdminFinanceStaffDuesManagementLogic(): FinanceStaffDuesServerState {
  const { user } = usePermissions();
  const { showToast } = useAdminNavigationLayoutToastStore();
  const errorText = useTranslations('admin_finance_staff_dues_management')('errorRetryText');
  const { debouncedSearch, roleFilter, branchFilter, currentPage, staffSortKey, staffSortDir, setCurrentPage } = useAdminFinanceStaffDuesManagementUrlState();
  const selectedBranchId = useSearchParams().get('branchId') || 'all';
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, branchId: selectedBranchId, role: user?.role, userId: user?.id }),
    [user?.tenantId, selectedBranchId, user?.role, user?.id],
  );
  const staffQuery = useQuery({
    queryKey: ADMIN_FINANCE_STAFF_DUES_MANAGEMENT_QUERY_KEYS.scopedKey(tenantScope, 'staff', { search: debouncedSearch, page: currentPage, role: roleFilter, branch: branchFilter, branchId: selectedBranchId, sortKey: staffSortKey, sortDir: staffSortDir }),
    placeholderData: (previousData, previousQuery) =>
      isSameStaffDuesTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
    queryFn: () => {
      const params: Record<string, string> = { search: debouncedSearch, page: String(currentPage), branchId: selectedBranchId, sortKey: staffSortKey, sortDir: staffSortDir, limit: '10' };
      if (roleFilter !== 'All') params.role = roleFilter;
      if (branchFilter !== 'All') params.branch = branchFilter;
      return AdminFinanceStaffDuesManagementApi.fetchStaff(params);
    },
  });
  useEffect(() => {
    if (staffQuery.status !== 'success') return;
    const total = staffQuery.data?.data?.total;
    if (typeof total !== 'number' || !Number.isFinite(total) || total < 0) return;
    const lastPage = Math.max(1, Math.ceil(total / 10));
    if (currentPage > lastPage) setCurrentPage(lastPage);
  }, [staffQuery.status, staffQuery.data?.data?.total, currentPage, setCurrentPage]);
  const summaryQuery = useQuery({
    queryKey: ADMIN_FINANCE_STAFF_DUES_MANAGEMENT_QUERY_KEYS.scopedKey(tenantScope, 'summary', selectedBranchId),
    placeholderData: (previousData, previousQuery) =>
      isSameStaffDuesTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
    queryFn: () => AdminFinanceStaffDuesManagementApi.fetchSummary(selectedBranchId),
  });
  const mutation = useAdminFinanceStaffDuesManagementDuePaymentMutation(showToast);
  const staff: import('@/app/frontend_admin/admin_finance/finance_staff_dues_management/types/AdminFinanceStaffDuesManagementTypes').Staff[] = staffQuery.data?.data?.staff ?? [];
  const loadAll = useCallback(async () => { await Promise.all([staffQuery.refetch(), summaryQuery.refetch()]); }, [staffQuery, summaryQuery]);
  useEffect(() => {
    if (staffQuery.error instanceof Error) showToast(errorText, 'error', 'finance-dues-staff-query-error');
    if (summaryQuery.error instanceof Error) showToast(errorText, 'error', 'finance-dues-summary-query-error');
  }, [staffQuery.error, summaryQuery.error, showToast, errorText]);
  return {
    staff, totalStaff: staffQuery.data?.data?.total ?? 0, summary: summaryQuery.data?.data ?? null,
    status: staffQuery.status, error: staffQuery.error ? errorText : '',
    summaryStatus: summaryQuery.status, summaryError: summaryQuery.error ? errorText : '',
    retryStaff: staffQuery.refetch, retrySummary: summaryQuery.refetch, saving: mutation.isPending, loadAll,
    payDue: mutation.payDue,
  };
}
