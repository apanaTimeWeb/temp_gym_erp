// RESPONSIBILITY: Surfaces safe domain error and success feedback via sonner toasts with deterministic deduplication IDs.
import { toast } from 'sonner';

import { isManagerTrainerScheduleDomainError } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleDomainError';

/**
 * @description Extracts a safe user-facing message for domain errors only; non-domain runtime errors fall back to i18n copy.
 */
export function getManagerTrainerScheduleErrorMessage(error: unknown, fallbackMessage: string): string {
  if (isManagerTrainerScheduleDomainError(error) && error.message.trim().length > 0) {
    return error.message;
  }
  return fallbackMessage;
}

/**
 * @description Displays an error toast via sonner using a deterministic toast ID.
 */
export function showManagerTrainerScheduleErrorToast(error: unknown, toastId: string, fallbackMessage: string): void {
  toast.error(getManagerTrainerScheduleErrorMessage(error, fallbackMessage), { id: toastId });
}

/**
 * @description Displays a success toast via sonner using a deterministic toast ID.
 */
export function showManagerTrainerScheduleSuccessToast(message: string, toastId: string): void {
  toast.success(message, { id: toastId });
}
