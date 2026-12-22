// RESPONSIBILITY: Module-local typed domain error for safe server-authored ApiFailure messages in store_point_of_sale.

/**
 * @description Represents a structured domain failure returned by the store_point_of_sale API envelope.
 * @dependencies None.
 */
export class ManagerStorePointOfSaleDomainError extends Error {
  public readonly statusCode?: number;
  public readonly errorCode?: string;

  constructor(message: string, options?: { statusCode?: number; errorCode?: string }) {
    super(message);
    this.name = 'ManagerStorePointOfSaleDomainError';
    this.statusCode = options?.statusCode;
    this.errorCode = options?.errorCode;
  }
}
