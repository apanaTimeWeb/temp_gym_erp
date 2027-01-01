// RESPONSIBILITY: Extracts safe plain-text error messages for domain failures only inside assigned_workout_plans.
import { isManagerAssignedWorkoutPlansDomainError } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/utils/ManagerAssignedWorkoutPlansDomainError';

export function getManagerAssignedWorkoutPlansErrorMessage(error: unknown, fallbackMessage: string): string {
  if (isManagerAssignedWorkoutPlansDomainError(error) && error.message.trim().length > 0) {
    return error.message;
  }
  return fallbackMessage;
}
