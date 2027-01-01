// RESPONSIBILITY: Owns the module-local domain error type and safe error message mapping for Grievance Resolution.
import type { ValidationErrorItem } from '@/lib/api';

/**
 * @description Typed domain error raised when a grievance API response returns `success: false`.
 * @dependencies Uses `ValidationErrorItem` from `@/lib/api`.
 * @edge-case Preserves backend `validationErrors[]` for inline RHF field mapping without leaking raw stack traces.
 */
export class ManagerGrievanceResolutionDomainError extends Error {
  readonly validationErrors?: ValidationErrorItem[];
  readonly statusCode?: number;

  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[], statusCode?: number) {
    super(safeBackendMessage);
    this.name = 'ManagerGrievanceResolutionDomainError';
    this.validationErrors = validationErrors;
    this.statusCode = statusCode;
  }
}

/**
 * @description Extracts a safe user-facing message strictly from domain errors; falls back to localized text for runtime/network errors.
 * @dependencies ManagerGrievanceResolutionDomainError.
 * @edge-case Never exposes raw JS Error.message, network stack details, or internal strings to the UI.
 */
export function getManagerGrievanceResolutionErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ManagerGrievanceResolutionDomainError && error.message.trim()) {
    return error.message;
  }
  return fallback;
}
