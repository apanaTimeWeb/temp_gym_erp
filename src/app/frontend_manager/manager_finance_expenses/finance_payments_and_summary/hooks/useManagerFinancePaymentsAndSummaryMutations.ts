// DATA FLOW: Payment form payload → useManagerFinancePaymentsAndSummaryMutations → ManagerFinancePaymentsAndSummaryApi → authoritative response → ManagerFinancePaymentsAndSummaryQueryKeys invalidation.
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ValidationErrorItem } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerFinancePaymentsAndSummaryApi } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.api';
import { ManagerFinancePaymentsAndSummaryQueryKeys } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.query_keys';
import type { ManagerFinancePaymentsAndSummaryPaymentFormOutput } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/schemas/manager_finance_payments_and_summary_payment_form.schemas';

export class ManagerFinanceValidationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[]) {
    super(safeBackendMessage);
    this.validationErrors = validationErrors;
  }
}

/**
 * @description Owns finance write operations and invalidates payment/summary server state after authoritative API success.
 * @dependencies ManagerFinancePaymentsAndSummaryApi, ManagerFinancePaymentsAndSummaryQueryKeys, and ManagerFinanceValidationError.
 * @edge-case Idempotency keys are supplied by the caller per user intent; failed mutations preserve field validationErrors for inline mapping.
 */
export function useManagerFinancePaymentsAndSummaryMutations() {
  const queryClient = useQueryClient();
  const createPayment = useMutation({
    mutationFn: async ({ payload, idempotencyKey }: { payload: ManagerFinancePaymentsAndSummaryPaymentFormOutput; idempotencyKey: string }) => {
      const response = await ManagerFinancePaymentsAndSummaryApi.createPayment(payload, idempotencyKey);
      if (!response.success) throw new ManagerFinanceValidationError(response.message || 'Unable to create payment', response.validationErrors);
      return response;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ManagerFinancePaymentsAndSummaryQueryKeys.all });
    }
  });
  return { createPayment };
}
