// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerFinancePaymentsAndSummaryApi } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.api';
import { ManagerFinancePaymentsAndSummaryQueryKeys } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.query_keys';

const FINANCE_STALE_TIME_MS = 60_000;
const FINANCE_GC_TIME_MS = 300_000;

/**
 * @description Coordinates tenant- and user-scoped paginated finance payment queries via ManagerFinancePaymentsAndSummaryApi.
 * @dependencies Uses ManagerFinancePaymentsAndSummaryApi, ManagerFinancePaymentsAndSummaryQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Preserves previous data during page/filter transitions and throws ManagerInfrastructureDomainError on !response.success.
 */
export function useManagerFinancePaymentsAndSummaryPayments(params: Record<string, string>) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerFinancePaymentsAndSummaryQueryKeys.payments(params, scope),
    queryFn: async () => {
      const res = await ManagerFinancePaymentsAndSummaryApi.fetchPayments(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load payments');
      return {
        payments: res.data?.payments ?? [],
        total: res.data?.total ?? 0
      };
    },
    staleTime: FINANCE_STALE_TIME_MS,
    gcTime: FINANCE_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}

/**
 * @description Loads the tenant- and user-scoped manager finance summary through the module query-key registry and owning API facade.
 * @dependencies Uses ManagerFinancePaymentsAndSummaryApi, ManagerFinancePaymentsAndSummaryQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Preserves empty summary data, request failures, and cache identity for the selected range.
 */
export function useManagerFinancePaymentsAndSummarySummary(range: string, startDate = '', endDate = '') {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerFinancePaymentsAndSummaryQueryKeys.summary(range, startDate, endDate, scope),
    queryFn: async () => {
      const params: Record<string, string> = { ...(range ? { range } : {}), ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) };
      const res = await ManagerFinancePaymentsAndSummaryApi.fetchFinanceSummary(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load finance summary');
      return res.data;
    },
    staleTime: FINANCE_STALE_TIME_MS,
    gcTime: FINANCE_GC_TIME_MS,
  });
}
