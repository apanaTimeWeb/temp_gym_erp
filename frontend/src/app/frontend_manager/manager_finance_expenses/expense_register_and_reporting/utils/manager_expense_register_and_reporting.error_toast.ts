// RESPONSIBILITY: Module-local deduplicated toast helpers using sonner with deterministic IDs (Rule 82).
import { toast } from 'sonner';

import { getManagerExpenseRegisterAndReportingErrorMessage } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/manager_expense_register_and_reporting.domain_error';

export function showManagerExpenseRegisterAndReportingSuccessToast(message: string, toastId: string): void {
  const safe = message.trim();
  if (!safe) return;
  toast.success(safe, { id: toastId });
}

export function showManagerExpenseRegisterAndReportingErrorToast(
  error: unknown,
  toastId: string,
  fallbackMessage: string,
): void {
  const safe = getManagerExpenseRegisterAndReportingErrorMessage(error, fallbackMessage).trim();
  if (!safe) return;
  toast.error(safe, { id: toastId });
}
