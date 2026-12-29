"use client";
// RESPONSIBILITY: Encapsulates all P&L state, sorting, filtering, and derived aggregates.
// DATA FLOW: AdminFinanceConstants → useAdminFinancePnlLogic → AdminFinancePnl → child components

import { FINANCE_PNL_STATUS_FILTERS, PNL_PERIOD_OPTIONS } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/constants/AdminFinanceBranchProfitAndLossConstants';
import { ADMIN_FINANCE_PNL_QUERY_KEYS, type AdminFinancePnlQueryTenantScope } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/constants/AdminFinanceBranchProfitAndLossQueryKeys';

import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AdminFinancePnlApi } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/api/admin_finance_branch_profit_and_loss_api';
import { useAdminFinancePnlUrlQuerySync } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/hooks/useAdminFinanceBranchProfitAndLossUrlQuerySync';
import { resolveAdminFinancePnlSafeErrorMessage } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/utils/AdminFinanceBranchProfitAndLossSafeError';
import type {
  BranchPnlRecord,
  BranchPnlAggregates,
  PnlPeriod,
  PnlStatusFilter,
  PnlSortKey,
  PnlSortDirection,
} from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/types/AdminFinanceBranchProfitAndLossTypes';
import { usePermissions } from '@/lib/usePermissions';

/** Prevents leaking stale P&L rows across tenant or user scope changes during refetch. */
export function isSamePnlTenantScope(
  previousKey: readonly unknown[] | undefined,
  tenantScope: AdminFinancePnlQueryTenantScope,
): boolean {
  if (!previousKey) return false;
  return (
    previousKey[2] === (tenantScope.tenantId ?? 'default') &&
    previousKey[3] === (tenantScope.userId ?? 'anonymous')
  );
}

/** @description useAdminFinancePnlLogic: Encapsulates all P&L state, sorting, filtering, and derived aggregates. @dependencies Consumes AdminFinanceQueryKeys, AdminFinancePnlApi, useAdminFinancePnlUrlQuerySync, AdminFinanceBranchProfitAndLossSafeError. @edge-case Prevents cross-tenant placeholderData reuse and redacts unsafe 5xx/JS/SQL error messages. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminFinancePnlLogic() {
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminFinancePnlQueryTenantScope>(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
  const { getValue, setValue } = useAdminFinancePnlUrlQuerySync();
  const rawPeriod = getValue('period');
  const period: PnlPeriod = PNL_PERIOD_OPTIONS.some((option) => option.value === rawPeriod)
    ? rawPeriod as PnlPeriod : 'THIS_MONTH';
  const rawStatus = getValue('status');
  const statusFilter: PnlStatusFilter = Object.values(FINANCE_PNL_STATUS_FILTERS).some((value) => value === rawStatus)
    ? rawStatus as PnlStatusFilter : 'ALL';
  const setPeriod = useCallback((value: PnlPeriod) => setValue('period', value, 'THIS_MONTH'), [setValue]);
  const setStatusFilter = useCallback((value: PnlStatusFilter) => setValue('status', value, 'ALL'), [setValue]);
  const [sortKey, setSortKey] = useState<PnlSortKey>('netProfit');
  const [sortDir, setSortDir] = useState<PnlSortDirection>('desc');
  const [expandedBranchId, setExpandedBranchId] = useState<string | null>(null);

  const filteredQuery = useQuery({
    queryKey: ADMIN_FINANCE_PNL_QUERY_KEYS.scopedKey(tenantScope, 'pnl', { period, status: statusFilter, sortKey, sortDir }),
    queryFn: () => AdminFinancePnlApi.fetchBranchPnl(period, { status: statusFilter, sortKey, sortDir }),
    placeholderData: (prev, previousQuery) =>
      isSamePnlTenantScope(previousQuery?.queryKey, tenantScope) ? prev : undefined,
  });

  const aggregateQuery = useQuery({
    queryKey: ADMIN_FINANCE_PNL_QUERY_KEYS.scopedKey(tenantScope, 'pnl-summary', { period }),
    queryFn: () => AdminFinancePnlApi.fetchBranchPnl(period),
    placeholderData: (prev, previousQuery) =>
      isSamePnlTenantScope(previousQuery?.queryKey, tenantScope) ? prev : undefined,
  });

  const sortedData: BranchPnlRecord[] = filteredQuery.data?.data ?? [];
  const rawData: BranchPnlRecord[] = useMemo(() => aggregateQuery.data?.data ?? [], [aggregateQuery.data?.data]);

  const aggregates: BranchPnlAggregates = useMemo(() => {
    const totalRevenue = rawData.reduce((sum, branch) => sum + branch.revenue, 0);
    const totalExpenses = rawData.reduce((sum, branch) => sum + branch.expenses, 0);
    const totalNetProfit = rawData.reduce((sum, branch) => sum + branch.netProfit, 0);
    const validCodes = rawData
      .map((branch) => branch.currency)
      .filter((code): code is string => typeof code === 'string' && /^[A-Z]{3}$/.test(code));
    const uniqueCodes = new Set(validCodes);
    const uniformCurrency = uniqueCodes.size === 1 && validCodes.length === rawData.length ? validCodes[0] : undefined;
    return {
      totalRevenue,
      totalExpenses,
      totalNetProfit,
      overallMarginPct: totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0,
      profitableBranches: rawData.filter((branch) => branch.status === FINANCE_PNL_STATUS_FILTERS.PROFITABLE).length,
      lossMakingBranches: rawData.filter((branch) => branch.status === FINANCE_PNL_STATUS_FILTERS.LOSS).length,
      currency: uniformCurrency,
    };
  }, [rawData]);

  const isPending = filteredQuery.isPending || aggregateQuery.isPending;
  const isError = filteredQuery.isError || aggregateQuery.isError;
  const errorMessage = isError
    ? resolveAdminFinancePnlSafeErrorMessage(filteredQuery.error ?? aggregateQuery.error, '')
    : '';
  const retry = async () => { await Promise.all([filteredQuery.refetch(), aggregateQuery.refetch()]); };
  /** Toggle sort: same key flips direction; new key defaults to desc */
  function handleSort(key: PnlSortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  /** Toggle row expansion; clicking the same row collapses it */
  function toggleExpand(branchId: string) {
    setExpandedBranchId((prev) => (prev === branchId ? null : branchId));
  }

  return {
    period,
    setPeriod,
    statusFilter,
    setStatusFilter,
    sortKey,
    sortDir,
    handleSort,
    expandedBranchId,
    toggleExpand,
    sortedData,
    aggregates,
    isEmpty: sortedData.length === 0,
    isPending,
    isError,
    errorMessage,
    retry,
  };
}
