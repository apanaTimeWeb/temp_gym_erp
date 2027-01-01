// RESPONSIBILITY: Module-local deduplicated toast helpers using sonner with deterministic IDs (Rule 82).
import { toast } from 'sonner';

import { getManagerCommunicationsAutomationsErrorMessage } from '@/app/frontend_manager/manager_communications/communications_automations/utils/manager_communications_automations.domain_error';

export function showManagerCommunicationsAutomationsSuccessToast(message: string, toastId: string): void {
  const safe = message.trim();
  if (!safe) return;
  toast.success(safe, { id: toastId });
}

export function showManagerCommunicationsAutomationsErrorToast(
  error: unknown,
  toastId: string,
  fallbackMessage: string,
): void {
  const safe = getManagerCommunicationsAutomationsErrorMessage(error, fallbackMessage).trim();
  if (!safe) return;
  toast.error(safe, { id: toastId });
}
