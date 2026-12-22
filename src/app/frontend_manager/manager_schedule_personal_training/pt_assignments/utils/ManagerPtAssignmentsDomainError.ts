// RESPONSIBILITY: Represents domain-level API failures with explicit status and error code metadata inside pt_assignments.

/**
 * @description Structured domain error thrown by pt_assignments query and mutation hooks on API envelope failure.
 * @dependencies None; pure TypeScript Error subclass.
 * @edge-case Preserves optional backend validation errors without leaking stack traces to UI.
 */
export class ManagerPtAssignmentsDomainError extends Error {
  public readonly statusCode?: number;
  public readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'ManagerPtAssignmentsDomainError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/**
 * @description Type guard narrowing unknown thrown values to ManagerPtAssignmentsDomainError.
 */
export function isManagerPtAssignmentsDomainError(error: unknown): error is ManagerPtAssignmentsDomainError {
  return error instanceof ManagerPtAssignmentsDomainError;
}
