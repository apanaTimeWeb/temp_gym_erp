// RESPONSIBILITY: Surfaces safe domain error and success feedback via sonner toasts with deterministic deduplication IDs.
import { toast } from 'sonner';

import { isManagerPtAssignmentsDomainError } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsDomainError';

/**
 * @description Extracts a safe user-facing message for domain errors only; non-domain runtime errors fall back to i18n copy.
 * @dependencies Uses isManagerPtAssignmentsDomainError only.
 * @edge-case Never exposes raw Error.message, stack traces, or transport internals to users.
 */
export function getManagerPtAssignmentsErrorMessage(error: unknown, fallbackMessage: string): string {
  if (isManagerPtAssignmentsDomainError(error) && error.message.trim().length > 0) {
    return error.message;
  }
  return fallbackMessage;
}

/**
 * @description Displays an error toast via sonner using a deterministic toast ID to prevent duplicate stacking.
 */
export function showManagerPtAssignmentsErrorToast(error: unknown, toastId: string, fallbackMessage: string): void {
  toast.error(getManagerPtAssignmentsErrorMessage(error, fallbackMessage), { id: toastId });
}

/**
 * @description Displays a success toast via sonner using a deterministic toast ID.
 */
export function showManagerPtAssignmentsSuccessToast(message: string, toastId: string): void {
  toast.success(message, { id: toastId });
}
