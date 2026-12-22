// DATA FLOW: User intent → this module mutation hook → module API → scoped query invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ValidationErrorItem } from '@/lib/api';

import { ManagerInfrastructureToManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureToManagerMinorUnits';

import { ManagerExpenseRegisterAndReportingApi } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.api';
import { ManagerExpenseRegisterAndReportingQueryKeys } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.query_keys';
import { useExpenseRegisterTenantScope } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingQueries';
import type { Expense } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/types/manager_expense_register_and_reporting.types';
import { ManagerExpenseRegisterAndReportingDomainError } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/manager_expense_register_and_reporting.domain_error';

export class ManagerExpenseValidationError extends ManagerExpenseRegisterAndReportingDomainError {
  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[]) {
    super(safeBackendMessage, validationErrors);
    this.name = 'ManagerExpenseValidationError';
  }
}

/** Coordinates expense create/update mutations in minor units with scoped cache invalidation. */
export function useSaveExpenseMutation() {
  const queryClient = useQueryClient();
  const scope = useExpenseRegisterTenantScope();

  return useMutation({
    mutationFn: async (data: Partial<Expense> & { idempotencyKey: string }) => {
      const { idempotencyKey, ...rest } = data;
      const payload: Partial<Expense> = {
        ...rest,
        amount: rest.amount === undefined ? undefined : ManagerInfrastructureToManagerMinorUnits(rest.amount),
      };
      const response = rest.id
        ? await ManagerExpenseRegisterAndReportingApi.updateExpense(rest.id, payload, idempotencyKey)
        : await ManagerExpenseRegisterAndReportingApi.createExpense(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerExpenseValidationError(response.message || '', response.validationErrors);
      }
      return response;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ManagerExpenseRegisterAndReportingQueryKeys.scopedAll(scope),
      });
    },
  });
}

/** Coordinates expense deletion mutations with idempotency key forwarding and scoped cache invalidation. */
export function useDeleteExpenseMutation() {
  const queryClient = useQueryClient();
  const scope = useExpenseRegisterTenantScope();

  return useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerExpenseRegisterAndReportingApi.deleteExpense(id, idempotencyKey);
      if (!response.success) {
        throw new ManagerExpenseRegisterAndReportingDomainError(response.message || '');
      }
      return response;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ManagerExpenseRegisterAndReportingQueryKeys.scopedAll(scope),
      });
    },
  });
}
