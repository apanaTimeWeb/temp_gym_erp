// RESPONSIBILITY: Represents domain-level API failures with explicit status and error code metadata inside staff_directory.

/**
 * @description Structured domain error thrown by staff_directory query, mutation, and export flows on API envelope failure.
 */
export class ManagerStaffDirectoryDomainError extends Error {
  public readonly statusCode?: number;
  public readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'ManagerStaffDirectoryDomainError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/**
 * @description Type guard narrowing unknown thrown values to ManagerStaffDirectoryDomainError.
 */
export function isManagerStaffDirectoryDomainError(error: unknown): error is ManagerStaffDirectoryDomainError {
  return error instanceof ManagerStaffDirectoryDomainError;
}
