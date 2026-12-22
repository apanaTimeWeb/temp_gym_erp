/**
 * Module-local domain error carrying a server-verified user-facing message.
 * Distinguishes safe API failure messages from raw runtime/network errors.
 */
export class ManagerWorkoutPlanManagementDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ManagerWorkoutPlanManagementDomainError';
  }
}
