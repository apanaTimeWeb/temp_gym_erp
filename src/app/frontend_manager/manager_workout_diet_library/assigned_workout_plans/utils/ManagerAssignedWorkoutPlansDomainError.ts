// RESPONSIBILITY: Represents domain-level API failures inside assigned_workout_plans.

export class ManagerAssignedWorkoutPlansDomainError extends Error {
  public readonly statusCode?: number;
  public readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'ManagerAssignedWorkoutPlansDomainError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export function isManagerAssignedWorkoutPlansDomainError(error: unknown): error is ManagerAssignedWorkoutPlansDomainError {
  return error instanceof ManagerAssignedWorkoutPlansDomainError;
}
