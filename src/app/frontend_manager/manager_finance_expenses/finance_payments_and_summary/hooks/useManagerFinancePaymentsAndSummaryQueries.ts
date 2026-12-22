// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerFinancePaymentsAndSummaryApi } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.api';
import { ManagerFinancePaymentsAndSummaryQueryKeys, type FinanceQueryTenantScope } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.query_keys';
import { ManagerFinancePaymentsAndSummaryDomainError } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryDomainError';

const FINANCE_STALE_TIME_MS = 60_000;
const FINANCE_GC_TIME_MS = 300_000;

function isSameScope(previousKey: readonly unknown[] | undefined, nextScope: readonly unknown[]): boolean {
  if (!previousKey || previousKey.length < nextScope.length) return false;
  return nextScope.every((segment, index) => Object.is(previousKey[index], segment));
}

function useFinanceScope(): FinanceQueryTenantScope {
  const { user } = usePermissions();
  return {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
}

/**
 * @description Coordinates tenant-, branch-, and user-scoped paginated finance payment queries via ManagerFinancePaymentsAndSummaryApi.
 * @dependencies Uses ManagerFinancePaymentsAndSummaryApi, ManagerFinancePaymentsAndSummaryQueryKeys, usePermissions(), and ManagerFinancePaymentsAndSummaryDomainError.
 * @edge-case Preserves previous data only within the same tenant/branch/user scope during page/filter transitions and skips invalid custom date ranges.
 */
export function useManagerFinancePaymentsAndSummaryPayments(params: Record<string, string>) {
  const scope = useFinanceScope();
  const scopedPrefix = ManagerFinancePaymentsAndSummaryQueryKeys.scopedAll(scope);
  const hasInvalidCustomRange = Boolean(
    params.range === 'custom' && params.startDate && params.endDate && params.startDate > params.endDate,
  );

  return useQuery({
    queryKey: ManagerFinancePaymentsAndSummaryQueryKeys.payments(params, scope),
    queryFn: async () => {
      const res = await ManagerFinancePaymentsAndSummaryApi.fetchPayments(params);
      if (!res.success) {
        throw new ManagerFinancePaymentsAndSummaryDomainError(
          res.message || 'Unable to load payments',
          res.validationErrors,
          res.statusCode,
        );
      }
      return {
        payments: res.data?.payments ?? [],
        total: res.data?.total ?? 0,
      };
    },
    enabled: !hasInvalidCustomRange,
    staleTime: FINANCE_STALE_TIME_MS,
    gcTime: FINANCE_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameScope(previousQuery?.queryKey, scopedPrefix) ? previousData : undefined,
  });
}

/**
 * @description Loads the tenant-, branch-, and user-scoped manager finance summary through the module query-key registry and owning API facade.
 * @dependencies Uses ManagerFinancePaymentsAndSummaryApi, ManagerFinancePaymentsAndSummaryQueryKeys, usePermissions(), and ManagerFinancePaymentsAndSummaryDomainError.
 * @edge-case Preserves empty summary data, request failures, scope isolation, and skips inverted custom date ranges.
 */
export function useManagerFinancePaymentsAndSummarySummary(range: string, startDate = '', endDate = '') {
  const scope = useFinanceScope();
  const hasInvalidCustomRange = Boolean(range === 'custom' && startDate && endDate && startDate > endDate);

  return useQuery({
    queryKey: ManagerFinancePaymentsAndSummaryQueryKeys.summary(range, startDate, endDate, scope),
    queryFn: async () => {
      const params: Record<string, string> = {
        ...(range ? { range } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      };
      const res = await ManagerFinancePaymentsAndSummaryApi.fetchFinanceSummary(params);
      if (!res.success) {
        throw new ManagerFinancePaymentsAndSummaryDomainError(
          res.message || 'Unable to load finance summary',
          res.validationErrors,
          res.statusCode,
        );
      }
      return res.data;
    },
    enabled: !hasInvalidCustomRange,
    staleTime: FINANCE_STALE_TIME_MS,
    gcTime: FINANCE_GC_TIME_MS,
  });
}
