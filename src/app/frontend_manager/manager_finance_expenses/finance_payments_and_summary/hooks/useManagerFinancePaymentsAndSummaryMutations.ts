// DATA FLOW: Payment form payload → useManagerFinancePaymentsAndSummaryMutations → ManagerFinancePaymentsAndSummaryApi → authoritative response → scoped cache invalidation.
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerFinancePaymentsAndSummaryApi } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.api';
import { ManagerFinancePaymentsAndSummaryQueryKeys } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.query_keys';
import type { ManagerFinancePaymentsAndSummaryPaymentFormOutput } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/schemas/manager_finance_payments_and_summary_payment_form.schemas';
import { ManagerFinancePaymentsAndSummaryDomainError } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryDomainError';

/** Preserved alias for module-local domain validation error handling. */
export const ManagerFinanceValidationError = ManagerFinancePaymentsAndSummaryDomainError;

/**
 * @description Owns finance write operations and invalidates tenant/branch/user-scoped payment and summary queries after authoritative API success.
 * @dependencies ManagerFinancePaymentsAndSummaryApi, ManagerFinancePaymentsAndSummaryQueryKeys, usePermissions(), and ManagerFinancePaymentsAndSummaryDomainError.
 * @edge-case Idempotency keys are supplied by the caller per user intent; failed mutations preserve field validationErrors for inline mapping. No optimistic update is used for financial writes.
 */
export function useManagerFinancePaymentsAndSummaryMutations() {
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };

  const createPayment = useMutation({
    mutationFn: async ({
      payload,
      idempotencyKey,
    }: {
      payload: ManagerFinancePaymentsAndSummaryPaymentFormOutput;
      idempotencyKey: string;
    }) => {
      const response = await ManagerFinancePaymentsAndSummaryApi.createPayment(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerFinancePaymentsAndSummaryDomainError(
          response.message || 'Unable to create payment',
          response.validationErrors,
          response.statusCode,
        );
      }
      return response;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ManagerFinancePaymentsAndSummaryQueryKeys.scopedAll(scope),
      });
    },
  });
  return { createPayment };
}
