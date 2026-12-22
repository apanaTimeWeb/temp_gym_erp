// DATA FLOW: Verified server session scope → TanStack Query → ManagerExpenseRegisterAndReportingApi → expenses UI.
'use client';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerExpenseRegisterAndReportingApi } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.api';
import {
  ManagerExpenseRegisterAndReportingQueryKeys,
  type ExpenseRegisterQueryTenantScope,
} from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.query_keys';
import { ManagerExpenseRegisterAndReportingDomainError } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/manager_expense_register_and_reporting.domain_error';

const EXPENSES_STALE_TIME_MS = 60_000;
const EXPENSES_GC_TIME_MS = 300_000;

/** Derives tenant/branch/user scope asynchronously from verified server session identity. */
export function useExpenseRegisterTenantScope(): ExpenseRegisterQueryTenantScope {
  const { user } = usePermissions();
  const branchId =
    user && 'branchId' in user && typeof user.branchId === 'string' ? user.branchId : null;
  return {
    tenantId: user?.tenantId ?? null,
    branchId,
    userId: user?.id ?? null,
  };
}

function isSameScopePrefix(previousKey: readonly unknown[] | undefined, scopeKey: readonly unknown[]): boolean {
  if (!previousKey || previousKey.length < scopeKey.length) return false;
  return scopeKey.every((segment, index) => previousKey[index] === segment);
}

/** Coordinates tenant-, branch-, and user-scoped paginated expenses list queries with scope-guarded placeholderData. */
export function useExpensesListQuery(params?: Record<string, string>) {
  const scope = useExpenseRegisterTenantScope();
  const scopeKey = ManagerExpenseRegisterAndReportingQueryKeys.scopedAll(scope);

  return useQuery({
    queryKey: ManagerExpenseRegisterAndReportingQueryKeys.list(params, scope),
    queryFn: async () => {
      const response = await ManagerExpenseRegisterAndReportingApi.fetchExpenses(params);
      if (!response.success || !response.data) {
        throw new ManagerExpenseRegisterAndReportingDomainError(response.message || '');
      }
      return response.data;
    },
    staleTime: EXPENSES_STALE_TIME_MS,
    gcTime: EXPENSES_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameScopePrefix(previousQuery?.queryKey, scopeKey) ? previousData : undefined,
  });
}

/** Coordinates tenant-, branch-, and user-scoped expense summary statistics via ManagerExpenseRegisterAndReportingApi. */
export function useExpensesStatsQuery(params?: Record<string, string>) {
  const scope = useExpenseRegisterTenantScope();

  return useQuery({
    queryKey: ManagerExpenseRegisterAndReportingQueryKeys.stats(params, scope),
    queryFn: async () => {
      const response = await ManagerExpenseRegisterAndReportingApi.fetchExpenseStats(params);
      if (!response.success || !response.data) {
        throw new ManagerExpenseRegisterAndReportingDomainError(response.message || '');
      }
      return response.data;
    },
    staleTime: EXPENSES_STALE_TIME_MS,
    gcTime: EXPENSES_GC_TIME_MS,
  });
}
