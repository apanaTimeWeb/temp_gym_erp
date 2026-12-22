// RESPONSIBILITY: Dispatches deterministic deduplicated toast notifications for Finance Payments & Summary via sonner.
'use client';

import { toast } from 'sonner';

import { getManagerFinancePaymentsAndSummaryErrorMessage } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryDomainError';

/**
 * @description Emits a deduplicated success toast via `sonner`.
 * @dependencies sonner toast primitive.
 * @edge-case Uses deterministic `id` to prevent stacked duplicate notifications on rapid retries.
 */
export function showManagerFinancePaymentsAndSummarySuccessToast(message: string, id: string): void {
  toast.success(message, { id });
}

/**
 * @description Emits a deduplicated error toast with safe domain-error extraction via `sonner`.
 * @dependencies sonner toast primitive and local domain error mapper.
 * @edge-case Never displays raw runtime Error messages or stack traces.
 */
export function showManagerFinancePaymentsAndSummaryErrorToast(error: unknown, id: string, fallback: string): void {
  toast.error(getManagerFinancePaymentsAndSummaryErrorMessage(error, fallback), { id });
}
