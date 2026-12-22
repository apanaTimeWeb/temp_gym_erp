// RESPONSIBILITY: Module-local deduplicated toast helpers using sonner with deterministic IDs (Rule 82).
import { toast } from 'sonner';

import { getManagerCommunicationsComposeErrorMessage } from '@/app/frontend_manager/manager_communications/communications_compose/utils/manager_communications_compose.domain_error';

export function showManagerCommunicationsComposeSuccessToast(message: string, toastId: string): void {
  const safe = message.trim();
  if (!safe) return;
  toast.success(safe, { id: toastId });
}

export function showManagerCommunicationsComposeErrorToast(
  error: unknown,
  toastId: string,
  fallbackMessage: string,
): void {
  const safe = getManagerCommunicationsComposeErrorMessage(error, fallbackMessage).trim();
  if (!safe) return;
  toast.error(safe, { id: toastId });
}
