// RESPONSIBILITY: Defines the module-local domain error type and safe user-facing error message mapper for membership_lifecycle.
import type { ValidationErrorItem } from '@/lib/api';

/** Module-local domain error carrying optional HTTP/error metadata and server field validation issues. */
export class ManagerMembershipLifecycleDomainError extends Error {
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
    this.name = 'ManagerMembershipLifecycleDomainError';
    this.statusCode = options?.statusCode;
    this.errorCode = options?.errorCode;
    this.validationErrors = options?.validationErrors;
  }
}

/** Checks whether an unknown thrown value is a membership_lifecycle domain error. */
export function isManagerMembershipLifecycleDomainError(
  error: unknown,
): error is ManagerMembershipLifecycleDomainError {
  if (error instanceof ManagerMembershipLifecycleDomainError) return true;
  return (
    typeof error === 'object'
    && error !== null
    && 'isDomainError' in error
    && (error as { isDomainError?: unknown }).isDomainError === true
    && typeof (error as { message?: unknown }).message === 'string'
  );
}

/** Returns a safe plain-text message for UI alerts and toasts without leaking runtime errors or stacks. */
export function getManagerMembershipLifecycleErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (isManagerMembershipLifecycleDomainError(error)) {
    const message = error.message.trim();
    if (message.length > 0) return message;
  }
  return fallback;
}
