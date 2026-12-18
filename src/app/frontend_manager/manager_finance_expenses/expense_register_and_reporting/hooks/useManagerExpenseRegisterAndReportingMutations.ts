// DATA FLOW: User intent → this module mutation hook → module API → query invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ValidationErrorItem } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureToManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureToManagerMinorUnits';

import { ManagerExpenseRegisterAndReportingApi } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.api';
import { ManagerExpenseRegisterAndReportingQueryKeys } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.query_keys';
import type { Expense } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/types/manager_expense_register_and_reporting.types';

export class ManagerExpenseValidationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[]) {
    super(safeBackendMessage);
    this.validationErrors = validationErrors;
  }
}

/**
 * @description Coordinates expense create/update mutations in minor units with idempotency key forwarding and cache invalidation.
 * @dependencies Uses ManagerExpenseRegisterAndReportingApi, ManagerExpenseRegisterAndReportingQueryKeys, ManagerInfrastructureToManagerMinorUnits, and ManagerExpenseValidationError.
 * @edge-case Throws ManagerExpenseValidationError on !response.success so caller can preserve idempotency key and map 400 validationErrors inline.
 */
export function useSaveExpenseMutation() {
  const queryClient = useQueryClient();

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
        throw new ManagerExpenseValidationError(response.message || 'Unable to save expense', response.validationErrors);
      }
      return response;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ManagerExpenseRegisterAndReportingQueryKeys.all });
    },
  });
}

/**
 * @description Coordinates expense deletion mutations with idempotency key forwarding and authoritative cache invalidation.
 * @dependencies Uses ManagerExpenseRegisterAndReportingApi, ManagerExpenseRegisterAndReportingQueryKeys, and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so row state stays intact for safe retry.
 */
export function useDeleteExpenseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerExpenseRegisterAndReportingApi.deleteExpense(id, idempotencyKey);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message || 'Unable to delete expense');
      }
      return response;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ManagerExpenseRegisterAndReportingQueryKeys.all });
    },
  });
}
