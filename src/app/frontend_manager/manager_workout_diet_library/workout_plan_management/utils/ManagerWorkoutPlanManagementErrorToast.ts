import { toast } from 'sonner';

import { ManagerWorkoutPlanManagementDomainError } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/utils/ManagerWorkoutPlanManagementDomainError';

/**
 * Returns the backend-provided message for explicit domain errors only.
 * Never leaks raw runtime, network, or stack error strings to users.
 */
export function getManagerWorkoutPlanManagementErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ManagerWorkoutPlanManagementDomainError && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

/** Shows a deterministic error toast via Sonner (Rule 82). */
export function showManagerWorkoutPlanManagementErrorToast(error: unknown, id: string, fallback: string): void {
  toast.error(getManagerWorkoutPlanManagementErrorMessage(error, fallback), { id });
}

/** Shows a deterministic success toast via Sonner (Rule 82). */
export function showManagerWorkoutPlanManagementSuccessToast(message: string, id: string): void {
  toast.success(message, { id });
}
