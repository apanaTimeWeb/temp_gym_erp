// RESPONSIBILITY: Defines the module-local domain error type and safe user-facing error message mapper for maintenance requests.
import type { ValidationErrorItem } from '@/lib/api';

/**
 * @description Module-local domain error carrying optional HTTP/error metadata and server field validation issues.
 * @dependencies Uses only `ValidationErrorItem` from `@/lib/api`.
 * @edge-case Marks `isDomainError = true` so UI/toast layers distinguish safe backend domain messages from raw runtime errors.
 */
export class ManagerMaintenanceRequestsDomainError extends Error {
  readonly isDomainError = true;
  readonly statusCode?: number;
  readonly errorCode?: string;
  readonly validationErrors?: ValidationErrorItem[];

  constructor(
    message: string,
    options?: {
      statusCode?: number;
      errorCode?: string;
      validationErrors?: ValidationErrorItem[];
    },
  ) {
    super(message);
    this.name = 'ManagerMaintenanceRequestsDomainError';
    this.statusCode = options?.statusCode;
    this.errorCode = options?.errorCode;
    this.validationErrors = options?.validationErrors;
  }
}

/**
 * @description Checks whether an unknown thrown value is a maintenance requests domain error.
 * @dependencies None.
 * @edge-case Returns false for plain runtime `Error`, network errors, strings, and nullish values.
 */
export function isManagerMaintenanceRequestsDomainError(
  error: unknown,
): error is ManagerMaintenanceRequestsDomainError {
  if (error instanceof ManagerMaintenanceRequestsDomainError) {
    return true;
  }
  return (
    typeof error === 'object'
    && error !== null
    && 'isDomainError' in error
    && (error as { isDomainError?: unknown }).isDomainError === true
    && typeof (error as { message?: unknown }).message === 'string'
  );
}

/**
 * @description Returns a safe plain-text message for UI alerts and toasts without leaking runtime errors or stacks.
 * @dependencies None.
 * @edge-case Uses `fallback` for non-domain errors or blank domain messages.
 */
export function getManagerMaintenanceRequestsErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (isManagerMaintenanceRequestsDomainError(error)) {
    const message = error.message.trim();
    if (message.length > 0) {
      return message;
    }
  }
  return fallback;
}
