// RESPONSIBILITY: Module-local deduplicated toast helpers using sonner with deterministic IDs (Rule 82).
import { toast } from 'sonner';

import { getManagerProfileAndSecurityErrorMessage } from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/manager_profile_and_security.domain_error';

export function showManagerProfileAndSecuritySuccessToast(message: string, toastId: string): void {
  const safe = message.trim();
  if (!safe) return;
  toast.success(safe, { id: toastId });
}

export function showManagerProfileAndSecurityErrorToast(
  error: unknown,
  toastId: string,
  fallbackMessage: string,
): void {
  const safe = getManagerProfileAndSecurityErrorMessage(error, fallbackMessage).trim();
  if (!safe) return;
  toast.error(safe, { id: toastId });
}
