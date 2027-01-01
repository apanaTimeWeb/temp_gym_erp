// RESPONSIBILITY: Module-local typed domain error for safe server-authored ApiFailure messages in store_order_management.

/**
 * @description Represents a structured domain failure returned by the store_order_management API envelope.
 * @dependencies None.
 */
export class ManagerStoreOrderManagementDomainError extends Error {
  public readonly statusCode?: number;
  public readonly errorCode?: string;

  constructor(message: string, options?: { statusCode?: number; errorCode?: string }) {
    super(message);
    this.name = 'ManagerStoreOrderManagementDomainError';
    this.statusCode = options?.statusCode;
    this.errorCode = options?.errorCode;
  }
}
