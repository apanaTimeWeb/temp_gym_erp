import { toast } from 'sonner';

import { ManagerExerciseLibraryDomainError } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/utils/ManagerExerciseLibraryDomainError';

/**
 * Returns the backend-provided message for explicit domain errors only.
 * Never leaks raw runtime, network, or stack error strings to users.
 */
export function getManagerExerciseLibraryErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ManagerExerciseLibraryDomainError && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

/** Shows a deterministic error toast via Sonner (Rule 82). */
export function showManagerExerciseLibraryErrorToast(error: unknown, id: string, fallback: string): void {
  toast.error(getManagerExerciseLibraryErrorMessage(error, fallback), { id });
}

/** Shows a deterministic success toast via Sonner (Rule 82). */
export function showManagerExerciseLibrarySuccessToast(message: string, id: string): void {
  toast.success(message, { id });
}
