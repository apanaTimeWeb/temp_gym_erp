// RESPONSIBILITY: Represents domain-level API failures with explicit status and error code metadata inside trainer_schedule.

/**
 * @description Structured domain error thrown by trainer_schedule query and mutation hooks on API envelope failure.
 * @dependencies None; pure TypeScript Error subclass.
 * @edge-case Preserves optional backend status and errorCode metadata without leaking stack traces to UI.
 */
export class ManagerTrainerScheduleDomainError extends Error {
  public readonly statusCode?: number;
  public readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'ManagerTrainerScheduleDomainError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/**
 * @description Type guard narrowing unknown thrown values to ManagerTrainerScheduleDomainError.
 */
export function isManagerTrainerScheduleDomainError(error: unknown): error is ManagerTrainerScheduleDomainError {
  return error instanceof ManagerTrainerScheduleDomainError;
}
