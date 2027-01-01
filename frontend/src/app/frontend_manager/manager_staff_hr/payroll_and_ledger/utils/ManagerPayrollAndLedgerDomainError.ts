// RESPONSIBILITY: Represents domain-level API failures with explicit status and error code metadata inside payroll_and_ledger.

/**
 * @description Structured domain error thrown by payroll_and_ledger query and mutation hooks on API envelope failure.
 */
export class ManagerPayrollAndLedgerDomainError extends Error {
  public readonly statusCode?: number;
  public readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'ManagerPayrollAndLedgerDomainError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/**
 * @description Type guard narrowing unknown thrown values to ManagerPayrollAndLedgerDomainError.
 */
export function isManagerPayrollAndLedgerDomainError(error: unknown): error is ManagerPayrollAndLedgerDomainError {
  return error instanceof ManagerPayrollAndLedgerDomainError;
}
