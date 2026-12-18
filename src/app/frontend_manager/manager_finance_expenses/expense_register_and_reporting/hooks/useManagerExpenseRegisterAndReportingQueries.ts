// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerExpenseRegisterAndReportingApi } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.api';
import { ManagerExpenseRegisterAndReportingQueryKeys } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.query_keys';

const EXPENSES_STALE_TIME_MS = 60_000;
const EXPENSES_GC_TIME_MS = 300_000;

/**
 * @description Coordinates tenant- and user-scoped paginated expenses list queries via ManagerExpenseRegisterAndReportingApi.
 * @dependencies Uses ManagerExpenseRegisterAndReportingApi, ManagerExpenseRegisterAndReportingQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Preserves previous data during page/filter transitions and throws ManagerInfrastructureDomainError on !response.success.
 */
export function useExpensesListQuery(params?: Record<string, string>) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerExpenseRegisterAndReportingQueryKeys.list(params, scope),
    queryFn: async () => {
      const response = await ManagerExpenseRegisterAndReportingApi.fetchExpenses(params);
      if (!response.success || !response.data) {
        throw new ManagerInfrastructureDomainError(response.message || 'Unable to load expenses');
      }
      return response.data;
    },
    staleTime: EXPENSES_STALE_TIME_MS,
    gcTime: EXPENSES_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}

/**
 * @description Coordinates tenant- and user-scoped expense summary statistics via ManagerExpenseRegisterAndReportingApi.
 * @dependencies Uses ManagerExpenseRegisterAndReportingApi, ManagerExpenseRegisterAndReportingQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so real backend errors surface without mock fallback.
 */
export function useExpensesStatsQuery(params?: Record<string, string>) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerExpenseRegisterAndReportingQueryKeys.stats(params, scope),
    queryFn: async () => {
      const response = await ManagerExpenseRegisterAndReportingApi.fetchExpenseStats(params);
      if (!response.success || !response.data) {
        throw new ManagerInfrastructureDomainError(response.message || 'Unable to load expense statistics');
      }
      return response.data;
    },
    staleTime: EXPENSES_STALE_TIME_MS,
    gcTime: EXPENSES_GC_TIME_MS,
  });
}
