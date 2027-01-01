"use client";
// RESPONSIBILITY: Business logic hook for the Payouts module with tenant-scoped cache isolation.
// DATA FLOW: URL/store state + tenant scope → TanStack Query + AdminPayoutsApi → presentation components

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { AdminPayoutsApi } from '@/app/frontend_admin/admin_finance/finance_payouts_management/api/admin_finance_payouts_management_api';
import { PAYOUTS_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_finance/finance_payouts_management/constants/AdminFinancePayoutsManagementConstants';
import { ADMIN_PAYOUTS_QUERY_KEYS, type AdminFinancePayoutsQueryTenantScope } from '@/app/frontend_admin/admin_finance/finance_payouts_management/constants/AdminFinancePayoutsManagementQueryKeys';
import { useAdminNavigationLayoutUrlQuerySync } from '@/app/frontend_admin/admin_finance/finance_payouts_management/hooks/useAdminFinancePayoutsManagementUrlQuerySync';
import { useAdminPayoutsStore } from '@/app/frontend_admin/admin_finance/finance_payouts_management/state/useAdminFinancePayoutsManagementStore';
import type { PayoutSortDirection, PayoutSortKey, PnlSortDirection, PnlSortKey } from '@/app/frontend_admin/admin_finance/finance_payouts_management/types/AdminFinancePayoutsManagementTypes';
import { normalizeAdminFinancePayoutsManagementUrlPage } from '@/app/frontend_admin/admin_finance/finance_payouts_management/utils/AdminFinancePayoutsManagementUrlPage';

export function isSamePayoutsTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminFinancePayoutsQueryTenantScope,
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

export function useAdminPayoutsLogic() {
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminFinancePayoutsQueryTenantScope>(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }),
    [user?.tenantId, user?.id],
  );
  const { activeTab, setActiveTab, monthFilter, setMonthFilter, gymFilter, setGymFilter, statusFilter, setStatusFilter, currentPage, setCurrentPage } = useAdminPayoutsStore();
  const [payoutSortKey, setPayoutSortKey] = useState<PayoutSortKey>('month');
  const [payoutSortDir, setPayoutSortDir] = useState<PayoutSortDirection>('desc');
  const [pnlSortKey, setPnlSortKey] = useState<PnlSortKey>('netProfit');
  const [pnlSortDir, setPnlSortDir] = useState<PnlSortDirection>('desc');

  useAdminNavigationLayoutUrlQuerySync([
    { key: 'month', value: monthFilter, defaultValue: 'all', setValue: (val) => { const normalized = typeof val === 'string' ? val : ''; if (normalized === 'all' || /^(?!0000)\d{4}-(?:0[1-9]|1[0-2])$/.test(normalized)) useAdminPayoutsStore.getState().setMonthFilter(normalized); } },
    { key: 'gym', value: gymFilter, defaultValue: 'all', setValue: (val) => useAdminPayoutsStore.getState().setGymFilter(typeof val === 'string' && val.trim() ? val : 'all') },
    { key: 'status', value: statusFilter, defaultValue: 'all', setValue: (val) => { const normalized = typeof val === 'string' ? val : ''; if (normalized === 'all' || ['pending', 'processing', 'paid', 'failed'].includes(normalized)) useAdminPayoutsStore.getState().setStatusFilter(normalized as 'all' | 'pending' | 'processing' | 'paid' | 'failed'); } },
    { key: 'page', value: currentPage, defaultValue: 1, setValue: (value) => setCurrentPage(normalizeAdminFinancePayoutsManagementUrlPage(value)) },
  ]);

  const listFilters = { month: monthFilter, gymId: gymFilter, status: statusFilter, page: currentPage, limit: PAYOUTS_ITEMS_PER_PAGE, sortKey: payoutSortKey, sortDir: payoutSortDir };
  const payoutsQuery = useQuery({
    queryKey: ADMIN_PAYOUTS_QUERY_KEYS.scopedKey(tenantScope, 'list', listFilters),
    queryFn: () => AdminPayoutsApi.fetchPayouts(listFilters),
    staleTime: 1000 * 60 * 5,
    placeholderData: (previousData, previousQuery) =>
      isSamePayoutsTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const pnlFilters = { month: monthFilter, gymId: gymFilter, sortKey: pnlSortKey, sortDir: pnlSortDir };
  const pnlQuery = useQuery({
    queryKey: ADMIN_PAYOUTS_QUERY_KEYS.scopedKey(tenantScope, 'pnl', pnlFilters),
    queryFn: () => AdminPayoutsApi.fetchPnL(pnlFilters).then((r) => r.data),
    staleTime: 1000 * 60 * 5,
    placeholderData: (previousData, previousQuery) =>
      isSamePayoutsTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const kpiFilters = { month: monthFilter, gymId: gymFilter };
  const kpiQuery = useQuery({
    queryKey: ADMIN_PAYOUTS_QUERY_KEYS.scopedKey(tenantScope, 'kpis', kpiFilters),
    queryFn: () => AdminPayoutsApi.fetchKPIs(kpiFilters).then((r) => r.data),
    staleTime: 1000 * 60 * 5,
    placeholderData: (previousData, previousQuery) =>
      isSamePayoutsTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const payoutsResponse = payoutsQuery.data;
  const filteredPayouts = payoutsResponse?.data ?? [];
  const totalPages = payoutsResponse?.meta?.totalPages ?? Math.max(1, Math.ceil(filteredPayouts.length / PAYOUTS_ITEMS_PER_PAGE));

  // EFFECT: Clamps URL pagination back within server-reported page bounds after records change.
  useEffect(() => {
    if (payoutsQuery.status !== 'success' || payoutsQuery.isFetching || !payoutsResponse?.meta) return;
    if (currentPage > totalPages) setCurrentPage(Math.max(1, totalPages));
  }, [payoutsQuery.status, payoutsQuery.isFetching, payoutsResponse?.meta, currentPage, totalPages, setCurrentPage]);

  return {
    activeTab, setActiveTab, monthFilter, setMonthFilter, gymFilter, setGymFilter, statusFilter, setStatusFilter, currentPage, setCurrentPage,
    status: payoutsQuery.status,
    payouts: filteredPayouts,
    allPayouts: filteredPayouts,
    pnlData: pnlQuery.data ?? [],
    kpis: kpiQuery.data,
    totalPages,
    totalItems: payoutsResponse?.meta?.total ?? filteredPayouts.length,
    pendingPnl: pnlQuery.isPending,
    pnlStatus: pnlQuery.status, pnlError: pnlQuery.error, retryPnl: () => pnlQuery.refetch(),
    error: payoutsQuery.error, retryPayouts: () => payoutsQuery.refetch(),
    kpiStatus: kpiQuery.status, kpiError: kpiQuery.error, retryKpis: () => kpiQuery.refetch(),
    payoutSortKey, payoutSortDir,
    onPayoutSort: (key: PayoutSortKey) => { if (payoutSortKey === key) setPayoutSortDir((c) => (c === 'asc' ? 'desc' : 'asc')); else { setPayoutSortKey(key); setPayoutSortDir('desc'); } setCurrentPage(1); },
    pnlSortKey, pnlSortDir,
    onPnlSort: (key: PnlSortKey) => { if (pnlSortKey === key) setPnlSortDir((c) => (c === 'asc' ? 'desc' : 'asc')); else { setPnlSortKey(key); setPnlSortDir('desc'); } },
  };
}
