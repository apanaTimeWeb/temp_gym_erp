// RESPONSIBILITY: Module-local deduplicated toast helpers using sonner with deterministic IDs (Rule 82).
import { toast } from 'sonner';

import { getManagerBusinessSettingsErrorMessage } from '@/app/frontend_manager/manager_dashboard/business_settings/utils/manager_business_settings.domain_error';

export function showManagerBusinessSettingsSuccessToast(message: string, toastId: string): void {
  const safe = message.trim();
  if (!safe) return;
  toast.success(safe, { id: toastId });
}

export function showManagerBusinessSettingsErrorToast(
  error: unknown,
  toastId: string,
  fallbackMessage: string,
): void {
  const safe = getManagerBusinessSettingsErrorMessage(error, fallbackMessage).trim();
  if (!safe) return;
  toast.error(safe, { id: toastId });
}
