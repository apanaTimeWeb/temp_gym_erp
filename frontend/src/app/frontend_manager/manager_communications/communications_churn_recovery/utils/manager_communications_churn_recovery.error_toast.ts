// RESPONSIBILITY: Module-local deduplicated toast helpers using sonner with deterministic IDs (Rule 82).
import { toast } from 'sonner';

import { getManagerCommunicationsChurnRecoveryErrorMessage } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/manager_communications_churn_recovery.domain_error';

export function showManagerCommunicationsChurnRecoverySuccessToast(message: string, toastId: string): void {
  const safe = message.trim();
  if (!safe) return;
  toast.success(safe, { id: toastId });
}

export function showManagerCommunicationsChurnRecoveryErrorToast(
  error: unknown,
  toastId: string,
  fallbackMessage: string,
): void {
  const safe = getManagerCommunicationsChurnRecoveryErrorMessage(error, fallbackMessage).trim();
  if (!safe) return;
  toast.error(safe, { id: toastId });
}
